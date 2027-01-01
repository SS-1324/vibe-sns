package com.vibesns.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * T59 DB마다 다르게 동작할 수 있는 부분: 동시 요청, 시각 정밀도, 시간대, 이모지.
 * 동시 요청은 실제로 커밋해야 확인되므로 되돌리기를 쓰지 않고, 만든 데이터를 직접 지운다.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class RealDbBehaviorTest extends ApiTestSupport {

    private static final int ROUNDS = 8;

    private record Member(String id, String token, Cookie refresh) {
    }

    @BeforeEach
    @AfterEach
    void clean() {
        String mine = "(SELECT member_id FROM members WHERE handle LIKE 'zz-%')";
        jdbcTemplate.update("DELETE FROM dm_messages WHERE sender_id IN " + mine);
        jdbcTemplate.update("DELETE FROM dm_conversations WHERE member_a IN " + mine + " OR member_b IN " + mine);
        jdbcTemplate.update("DELETE FROM notifications WHERE actor_id IN " + mine + " OR recipient_id IN " + mine);
        jdbcTemplate.update("DELETE FROM follows WHERE follower_id IN " + mine);
        jdbcTemplate.update("DELETE FROM post_likes WHERE member_id IN " + mine);
        jdbcTemplate.update("DELETE FROM posts WHERE member_id IN " + mine);
        jdbcTemplate.update("DELETE FROM payments WHERE member_id IN " + mine);
        jdbcTemplate.update("DELETE FROM owned_themes WHERE member_id IN " + mine);
        jdbcTemplate.update("DELETE FROM sites WHERE owner_id IN " + mine);
        jdbcTemplate.update("DELETE FROM members WHERE handle LIKE 'zz-%'");
    }

    private Member join(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, handle, "secret123")));
        MockHttpServletResponse login = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"" + handle + "\",\"password\":\"secret123\"}")).andReturn().getResponse();
        String body = login.getContentAsString();
        return new Member(JsonPath.read(body, "$.data.member.id"), JsonPath.read(body, "$.data.accessToken"),
                login.getCookie("vibe_rt"));
    }

    private MockHttpServletResponse call(Member who, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + who.token())
                .contentType(MediaType.APPLICATION_JSON)).andReturn().getResponse();
    }

    private Callable<Integer> status(Member who, MockHttpServletRequestBuilder request) {
        return () -> call(who, request).getStatus();
    }

    /** 모두 준비된 뒤 한꺼번에 시작한다 */
    private List<Integer> together(List<Callable<Integer>> calls) throws Exception {
        CyclicBarrier start = new CyclicBarrier(calls.size());
        ExecutorService pool = Executors.newFixedThreadPool(calls.size());
        try {
            List<Future<Integer>> running = new ArrayList<>();
            for (Callable<Integer> call : calls) {
                running.add(pool.submit(() -> {
                    start.await();
                    return call.call();
                }));
            }
            List<Integer> result = new ArrayList<>();
            for (Future<Integer> f : running) result.add(f.get());
            return result;
        } finally {
            pool.shutdownNow();
        }
    }

    private static String text(String content) {
        return "{\"kind\":\"text\",\"content\":\"" + content + "\"}";
    }

    @Test
    void 둘이_동시에_첫_DM을_보내도_모두_보내진다() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            Member a = join("zz-a" + i + "x");
            Member b = join("zz-b" + i + "x");
            List<Integer> result = together(List.of(
                    status(a, post("/api/v1/dm/" + b.id() + "/messages").content(text("a1"))),
                    status(b, post("/api/v1/dm/" + a.id() + "/messages").content(text("b1"))),
                    status(a, post("/api/v1/dm/" + b.id() + "/messages").content(text("a2"))),
                    status(b, post("/api/v1/dm/" + a.id() + "/messages").content(text("b2")))));
            assertThat(result).as("round " + i).allMatch(s -> s / 100 == 2);
            List<String> seen = JsonPath.read(call(a, get("/api/v1/dm/" + b.id() + "/messages")).getContentAsString(),
                    "$.data.messages[*].content");
            assertThat(seen).containsExactlyInAnyOrder("a1", "a2", "b1", "b2");
        }
    }

    @Test
    void 사이트를_동시에_만들어도_무료_한도를_넘지_않는다() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            Member a = join("zz-s" + i + "x");
            List<Callable<Integer>> calls = new ArrayList<>();
            for (int n = 0; n < 4; n++) {
                calls.add(status(a, post("/api/v1/members/me/sites").content("{\"templateId\":\"gallery\"}")));
            }
            List<Integer> result = together(calls);
            assertThat(result).as("round " + i).noneMatch(s -> s >= 500);
            assertThat(result.stream().filter(s -> s / 100 == 2)).hasSize(1);
        }
    }

    @Test
    void 좋아요와_팔로우를_동시에_눌러도_한_번만_세고_오류가_없다() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            Member a = join("zz-l" + i + "x");
            List<Callable<Integer>> calls = new ArrayList<>();
            for (int n = 0; n < 4; n++) {
                calls.add(status(a, put("/api/v1/posts/post-1/like")));
                calls.add(status(a, put("/api/v1/follows/haneul")));
            }
            assertThat(together(calls)).as("round " + i).allMatch(s -> s / 100 == 2);
        }
    }

    @Test
    void 지우는_글을_동시에_누르거나_공유해도_서버_오류가_없다() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            Member a = join("zz-e" + i + "x");
            Member b = join("zz-f" + i + "x");
            String postId = JsonPath.read(mockMvc.perform(multipart("/api/v1/posts").param("text", "곧 지울 글")
                    .header("Authorization", "Bearer " + a.token())).andReturn().getResponse().getContentAsString(), "$.data.id");
            List<Callable<Integer>> calls = List.of(
                    status(a, delete("/api/v1/posts/" + postId)),
                    status(b, put("/api/v1/posts/" + postId + "/like")),
                    status(b, put("/api/v1/posts/" + postId + "/repost")),
                    status(b, post("/api/v1/dm/" + a.id() + "/messages")
                            .content("{\"kind\":\"post\",\"content\":\"" + postId + "\"}")));
            List<Integer> result = together(calls);
            assertThat(result.get(0)).as("round " + i).isEqualTo(200);
            assertThat(result).as("round " + i).allMatch(s -> s == 200 || s == 404);
            assertThat(call(a, get("/api/v1/posts/" + postId)).getStatus()).isEqualTo(404);
        }
    }

    @Test
    void 대화_중에_둘이_동시에_보내도_오류가_없다() throws Exception {
        Member a = join("zz-talk-ax");
        Member b = join("zz-talk-bx");
        call(a, post("/api/v1/dm/" + b.id() + "/messages").content(text("hi")));
        for (int i = 0; i < ROUNDS; i++) {
            assertThat(together(List.of(
                    status(a, post("/api/v1/dm/" + b.id() + "/messages").content(text("1"))),
                    status(b, post("/api/v1/dm/" + a.id() + "/messages").content(text("2"))),
                    status(a, post("/api/v1/dm/" + b.id() + "/read")),
                    status(b, post("/api/v1/dm/" + a.id() + "/read"))))).as("round " + i).allMatch(s -> s / 100 == 2);
        }
    }

    @Test
    void 결제를_동시에_눌러도_한_번만_기록된다() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            Member a = join("zz-p" + i + "x");
            List<Callable<Integer>> calls = new ArrayList<>();
            for (int n = 0; n < 3; n++) {
                calls.add(status(a, post("/api/v1/members/me/plan/premium").content("{\"method\":\"card\"}")));
                calls.add(status(a, post("/api/v1/members/me/themes/bunny-milk").content("{\"method\":\"card\"}")));
            }
            assertThat(together(calls)).as("round " + i).allMatch(s -> s / 100 == 2);
            assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM payments WHERE member_id = "
                    + a.id().substring(2), Integer.class)).isEqualTo(2);
        }
    }

    @Test
    void 여러_회원이_동시에_재발급해도_오류가_없다() throws Exception {
        List<Member> members = new ArrayList<>();
        for (int n = 0; n < 6; n++) members.add(join("zz-r" + n + "x"));
        List<Cookie> cookies = new ArrayList<>(members.stream().map(Member::refresh).toList());
        for (int i = 0; i < ROUNDS; i++) {
            List<Callable<Integer>> calls = new ArrayList<>();
            for (int n = 0; n < cookies.size(); n++) {
                int at = n;
                calls.add(() -> {
                    MockHttpServletResponse r = mockMvc.perform(post("/api/v1/auth/refresh").cookie(cookies.get(at)))
                            .andReturn().getResponse();
                    if (r.getStatus() == 200) cookies.set(at, r.getCookie("vibe_rt"));
                    return r.getStatus();
                });
            }
            assertThat(together(calls)).as("round " + i).allMatch(s -> s == 200);
        }
    }

    @Test
    void 시각은_초보다_정밀하게_저장된다() throws Exception {
        join("zz-time");
        Long memberId = jdbcTemplate.queryForObject("SELECT member_id FROM members WHERE handle = 'zz-time'", Long.class);
        LocalDateTime time = LocalDateTime.of(2026, 1, 2, 3, 4, 5, 123_456_000);
        jdbcTemplate.update("INSERT INTO posts (member_id, text, created_at) VALUES (?, 't', ?)", memberId, time);
        assertThat(jdbcTemplate.queryForObject("SELECT created_at FROM posts WHERE member_id = ?", LocalDateTime.class, memberId))
                .isEqualTo(time);
    }

    @Test
    void 이모지와_지금_시각이_그대로_나온다() throws Exception {
        Member a = join("zz-emoji");
        call(a, post("/api/v1/dm/haneul/messages").content(text("토끼 🐰👩‍👩‍👧 안녕")));
        String body = call(a, get("/api/v1/dm/haneul/messages")).getContentAsString(StandardCharsets.UTF_8);
        assertThat(JsonPath.<String>read(body, "$.data.messages[0].content")).isEqualTo("토끼 🐰👩‍👩‍👧 안녕");
        OffsetDateTime at = OffsetDateTime.parse(JsonPath.<String>read(body, "$.data.messages[0].time"));
        assertThat(Duration.between(at, OffsetDateTime.now()).abs()).isLessThan(Duration.ofMinutes(1));
    }
}
