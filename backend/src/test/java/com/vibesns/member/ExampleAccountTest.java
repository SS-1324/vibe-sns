package com.vibesns.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.service.ExampleAccountInitializer;
import com.vibesns.support.ApiTestSupport;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** T62~T64 예시 계정 로그인 · 예시 DM과 알림 · 예시 이미지 */
class ExampleAccountTest extends ApiTestSupport {

    private static final String PASSWORD = "testonly123";

    @Autowired
    private MemberMapper memberMapper;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private void start(String seedPassword) {
        new ExampleAccountInitializer(memberMapper, passwordEncoder, seedPassword).run(null);
    }

    private ResultActions login(String handle, String password) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"%s\",\"password\":\"%s\"}".formatted(handle, password)));
    }

    private MockHttpServletRequestBuilder asHaneul(MockHttpServletRequestBuilder request) throws Exception {
        String body = login("haneul", PASSWORD).andReturn().getResponse().getContentAsString();
        return request.header("Authorization", "Bearer " + JsonPath.<String>read(body, "$.data.accessToken"));
    }

    private List<String> hashes() {
        return jdbcTemplate.queryForList("SELECT password_hash FROM members WHERE example_key IS NOT NULL", String.class);
    }

    @Test
    void 비밀번호를_정하면_예시_회원_6명이_로그인하고_BCrypt로만_저장된다() throws Exception {
        start(PASSWORD);
        for (String handle : List.of("haneul", "minji", "doyun", "sora", "jiho", "pixelbear")) {
            login(handle, PASSWORD).andExpect(status().isOk()).andExpect(jsonPath("$.data.member.id").value(handle));
        }
        login("haneul", "wrong9999").andExpect(status().isUnauthorized());
        assertThat(hashes()).hasSize(6).doesNotHaveDuplicates()
                .allMatch(h -> h.matches("\\$2[aby]\\$10\\$.{53}") && !h.contains(PASSWORD));
    }

    @Test
    void 비밀번호가_없거나_규칙에_안_맞으면_로그인은_막혀_있다() throws Exception {
        for (String bad : List.of("", "  ", "short1", "onlyletters")) {
            start(bad);
            login("haneul", bad).andExpect(status().isUnauthorized());
        }
        assertThat(hashes()).allMatch(h -> !h.startsWith("$2"));
    }

    @Test
    void 이미_켜진_계정과_탈퇴한_계정은_건드리지_않는다() throws Exception {
        start(PASSWORD);
        jdbcTemplate.update("UPDATE members SET status = 'WITHDRAWN', handle = NULL WHERE example_key = 'sora'");
        List<String> before = hashes();
        start("another456");
        assertThat(hashes()).isEqualTo(before);
        login("haneul", PASSWORD).andExpect(status().isOk());
        login("sora", "another456").andExpect(status().isUnauthorized());
    }

    @Test
    void 하늘의_예시_대화와_알림이_보인다() throws Exception {
        start(PASSWORD);
        mockMvc.perform(asHaneul(get("/api/v1/dm")))
                .andExpect(jsonPath("$.data[*].partner").value(org.hamcrest.Matchers.containsInAnyOrder("minji", "sora", "pixelbear")))
                .andExpect(jsonPath("$.data[?(@.partner == 'minji')].unread").value(2))
                .andExpect(jsonPath("$.data[?(@.partner == 'sora')].unread").value(0))
                .andExpect(jsonPath("$.data[?(@.partner == 'pixelbear')].unread").value(1));
        mockMvc.perform(asHaneul(get("/api/v1/dm/minji/messages")))
                .andExpect(jsonPath("$.data.messages.length()").value(4))
                .andExpect(jsonPath("$.data.messages[1].content").value("헉 고마워요 🐰 써 보셨어요?"))
                .andExpect(jsonPath("$.data.messages[2].content").value("post-1"));
        mockMvc.perform(asHaneul(get("/api/v1/notifications")))
                .andExpect(jsonPath("$.data[*].actorId").value(org.hamcrest.Matchers.contains("minji", "jiho", "pixelbear")))
                .andExpect(jsonPath("$.data[*].read").value(org.hamcrest.Matchers.contains(false, false, true)));
        // 좋아요 수는 화면의 예시 숫자 그대로
        String mock = Files.readString(Path.of("../src/mocks/posts.json"), StandardCharsets.UTF_8);
        List<Integer> likes = JsonPath.read(mock, "$[?(@.id == 'post-6')].likes");
        mockMvc.perform(get("/api/v1/posts/post-6")).andExpect(jsonPath("$.data.likes").value(likes.get(0)));
    }

    @Test
    void DB에_적힌_예시_이미지는_모두_파일이_있다() {
        List<String> values = jdbcTemplate.queryForList("""
                SELECT avatar_url FROM members WHERE avatar_url IS NOT NULL
                UNION SELECT url FROM post_images
                UNION SELECT video_thumbnail FROM posts WHERE video_thumbnail IS NOT NULL
                UNION SELECT cover_image FROM sites WHERE cover_image IS NOT NULL
                UNION SELECT thumbnail FROM templates
                UNION SELECT content FROM dm_messages WHERE kind = 'photo'""", String.class);
        values.addAll(jdbcTemplate.queryForList("SELECT design_json FROM themes", String.class));
        TreeSet<String> paths = new TreeSet<>();
        for (String value : values) {
            Matcher m = Pattern.compile("/mock/[A-Za-z0-9/_.-]+").matcher(value);
            while (m.find()) paths.add(m.group());
        }
        assertThat(paths).hasSizeGreaterThan(20).allMatch(p -> Files.isRegularFile(Path.of("../public" + p)));
    }
}
