package com.vibesns.post;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import com.vibesns.support.TestImages;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

/** T40 글 · 사진 · 피드 · 좋아요 · 리포스트 */
class PostTest extends ApiTestSupport {

    private String alice;
    private String bob;

    @BeforeEach
    void users() throws Exception {
        alice = tokenOf("alice-p");
        bob = tokenOf("bob-p");
    }

    private String tokenOf(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, handle, "secret123")));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"%s\",\"password\":\"secret123\"}".formatted(handle)))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    private ResultActions write(String token, String text, MockMultipartFile... images) throws Exception {
        MockMultipartHttpServletRequestBuilder builder = multipart("/api/v1/posts");
        for (MockMultipartFile image : images) builder.file(image);
        if (text != null) builder.param("text", text);
        return mockMvc.perform(builder.header("Authorization", "Bearer " + token));
    }

    private static MockMultipartFile photo(int i) throws Exception {
        return new MockMultipartFile("images", "p" + i + ".png", "image/png", TestImages.png(40 + i, 30));
    }

    private static String id(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.data.id");
    }

    @Test
    void 사진을_붙여_쓴_글은_로그인하지_않은_사람도_볼_수_있다() throws Exception {
        String postId = id(write(alice, "첫 글이에요", photo(1), photo(2))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.text").value("첫 글이에요"))
                .andExpect(jsonPath("$.data.photos.length()").value(2))
                .andExpect(jsonPath("$.data.author.handle").value("alice-p"))
                .andExpect(jsonPath("$.data.video").doesNotExist()));
        assertThat(postId).startsWith("p-");

        String photoUrl = JsonPath.read(mockMvc.perform(get("/api/v1/posts/" + postId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.likedByMe").value(false))
                .andReturn().getResponse().getContentAsString(), "$.data.photos[0]");
        assertThat(photoUrl).startsWith("/api/v1/images/post/");
        mockMvc.perform(get(photoUrl)).andExpect(status().isOk());
    }

    @Test
    void 글_규칙() throws Exception {
        write(alice, "").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fieldErrors.text").value("글이나 사진을 넣어 주세요."));
        write(alice, "가".repeat(201)).andExpect(jsonPath("$.error.fieldErrors.text").value("글은 200자까지 쓸 수 있어요."));
        MockMultipartFile[] eleven = new MockMultipartFile[11];
        for (int i = 0; i < 11; i++) eleven[i] = photo(i);
        write(alice, "많이", eleven).andExpect(jsonPath("$.error.fieldErrors.images").exists());
        write(alice, "가짜", new MockMultipartFile("images", "x.png", "image/png", "nope".getBytes()))
                .andExpect(jsonPath("$.error.code").value("INVALID_IMAGE"));
        mockMvc.perform(multipart("/api/v1/posts").param("text", "로그인 없이")).andExpect(status().isUnauthorized());

        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM posts WHERE example_key IS NULL", Integer.class);
        assertThat(count).isZero();
    }

    @Test
    void 인용_글() throws Exception {
        String original = id(write(alice, "원래 글"));
        mockMvc.perform(multipart("/api/v1/posts").param("text", "인용").param("quoteOf", original)
                        .header("Authorization", "Bearer " + bob))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.data.quoteOf").value(original));
        mockMvc.perform(multipart("/api/v1/posts").param("quoteOf", "post-2").header("Authorization", "Bearer " + bob))
                .andExpect(status().isCreated());
        mockMvc.perform(multipart("/api/v1/posts").param("quoteOf", "p-999999").header("Authorization", "Bearer " + bob))
                .andExpect(jsonPath("$.error.fieldErrors.quoteOf").exists());
        mockMvc.perform(multipart("/api/v1/posts").param("quoteOf", "post-999").header("Authorization", "Bearer " + bob))
                .andExpect(jsonPath("$.error.fieldErrors.quoteOf").exists());
    }

    @Test
    void 좋아요와_리포스트는_한_사람이_한_번만() throws Exception {
        String postId = id(write(alice, "눌러 주세요"));
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(put("/api/v1/posts/" + postId + "/like").header("Authorization", "Bearer " + bob))
                    .andExpect(jsonPath("$.data.count").value(1)).andExpect(jsonPath("$.data.active").value(true));
            mockMvc.perform(put("/api/v1/posts/" + postId + "/repost").header("Authorization", "Bearer " + bob))
                    .andExpect(jsonPath("$.data.count").value(1));
        }
        mockMvc.perform(put("/api/v1/posts/" + postId + "/like").header("Authorization", "Bearer " + alice))
                .andExpect(jsonPath("$.data.count").value(2));
        mockMvc.perform(get("/api/v1/posts/" + postId).header("Authorization", "Bearer " + bob))
                .andExpect(jsonPath("$.data.likes").value(2))
                .andExpect(jsonPath("$.data.reposts").value(1))
                .andExpect(jsonPath("$.data.likedByMe").value(true))
                .andExpect(jsonPath("$.data.repostedByMe").value(true));
        mockMvc.perform(delete("/api/v1/posts/" + postId + "/like").header("Authorization", "Bearer " + bob))
                .andExpect(jsonPath("$.data.count").value(1)).andExpect(jsonPath("$.data.active").value(false));
        mockMvc.perform(put("/api/v1/posts/p-999999/like").header("Authorization", "Bearer " + bob))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/v1/posts/" + postId + "/like")).andExpect(status().isUnauthorized());
    }

    @Test
    void 피드는_글과_리포스트를_최신순으로_섞고_커서로_빠짐없이_이어_불러온다() throws Exception {
        String first = id(write(alice, "1"));
        for (int i = 2; i <= 6; i++) write(alice, String.valueOf(i));
        mockMvc.perform(put("/api/v1/posts/" + first + "/repost").header("Authorization", "Bearer " + bob));

        String page1 = mockMvc.perform(get("/api/v1/posts/feed").param("size", "4"))
                .andExpect(jsonPath("$.data.items.length()").value(4))
                .andExpect(jsonPath("$.data.items[0].kind").value("REPOST"))
                .andExpect(jsonPath("$.data.items[0].postId").value(first))
                .andExpect(jsonPath("$.data.members[0].handle").value("bob-p"))
                .andExpect(jsonPath("$.data.nextCursor").isString())
                .andReturn().getResponse().getContentAsString();
        String cursor = JsonPath.read(page1, "$.data.nextCursor");
        // 그 뒤에는 예시 글(시드)이 이어진다
        String page2 = mockMvc.perform(get("/api/v1/posts/feed").param("size", "3").param("cursor", cursor))
                .andExpect(jsonPath("$.data.items.length()").value(3))
                .andExpect(jsonPath("$.data.nextCursor").isString())
                .andReturn().getResponse().getContentAsString();

        List<String> keys = new java.util.ArrayList<>();
        for (String page : List.of(page1, page2)) {
            List<String> kinds = JsonPath.read(page, "$.data.items[*].kind");
            List<String> ids = JsonPath.read(page, "$.data.items[*].postId");
            for (int i = 0; i < ids.size(); i++) keys.add(kinds.get(i) + ids.get(i));
        }
        Set<String> unique = new HashSet<>(keys);
        assertThat(keys).hasSize(7).allMatch(k -> k.matches("(POST|REPOST)p-\\d+"));
        assertThat(unique).hasSize(7);

        mockMvc.perform(get("/api/v1/posts/feed").param("cursor", "garbage!")).andExpect(status().isBadRequest());
    }

    private ResultActions remove(String token, String postId) throws Exception {
        return mockMvc.perform(delete("/api/v1/posts/" + postId).header("Authorization", "Bearer " + token));
    }

    private String dm(String token, String partnerId, String postId) throws Exception {
        return mockMvc.perform(post("/api/v1/dm/" + partnerId + "/messages").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"kind\":\"post\",\"content\":\"" + postId + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    @Test
    void 글은_쓴_사람만_지울_수_있다() throws Exception {
        String postId = id(write(alice, "지키는 글"));
        mockMvc.perform(delete("/api/v1/posts/" + postId)).andExpect(status().isUnauthorized());
        remove(bob, postId).andExpect(status().isForbidden());
        remove(bob, "post-1").andExpect(status().isForbidden());
        remove(alice, "p-999999").andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/posts/" + postId)).andExpect(status().isOk());
    }

    @Test
    void 지운_글은_사라지고_인용과_DM은_남는다() throws Exception {
        ResultActions written = write(alice, "지울 글", photo(1));
        String postId = id(written);
        String aliceId = JsonPath.read(written.andReturn().getResponse().getContentAsString(), "$.data.authorId");
        for (String action : List.of("like", "repost")) {
            mockMvc.perform(put("/api/v1/posts/" + postId + "/" + action).header("Authorization", "Bearer " + bob))
                    .andExpect(status().isOk());
        }
        String quoteId = id(mockMvc.perform(multipart("/api/v1/posts").param("text", "인용").param("quoteOf", postId)
                .header("Authorization", "Bearer " + bob)));
        dm(bob, aliceId, postId);
        write(alice, "남는 글");
        mockMvc.perform(get("/api/v1/posts/feed").param("author", aliceId)).andExpect(jsonPath("$.data.postCount").value(2));

        remove(alice, postId).andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/posts/" + postId)).andExpect(status().isNotFound());
        remove(alice, postId).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/posts/feed").param("author", aliceId))
                .andExpect(jsonPath("$.data.postCount").value(1))
                .andExpect(jsonPath("$.data.items.length()").value(1));
        mockMvc.perform(get("/api/v1/posts/feed")).andExpect(jsonPath("$.data.postCount").doesNotExist());
        mockMvc.perform(get("/api/v1/posts/" + quoteId)).andExpect(jsonPath("$.data.quoteOf").value(postId));
        // 지운 글의 좋아요 · 리포스트 알림은 사라지고, 인용한 글을 가리키는 알림은 남는다
        mockMvc.perform(get("/api/v1/notifications").header("Authorization", "Bearer " + alice))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].type").value("quote"));
        mockMvc.perform(get("/api/v1/dm").header("Authorization", "Bearer " + alice))
                .andExpect(jsonPath("$.data[0].last.kind").value("post"))
                .andExpect(jsonPath("$.data[0].last.content").doesNotExist());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void 글을_지우면_사진_파일도_지운다() throws Exception {
        try {
            ResultActions written = write(alice, "사진 글", photo(1));
            String url = JsonPath.read(written.andReturn().getResponse().getContentAsString(), "$.data.photos[0]");
            mockMvc.perform(get(url)).andExpect(status().isOk());
            remove(alice, id(written)).andExpect(status().isOk());
            mockMvc.perform(get(url)).andExpect(status().isNotFound());
        } finally {
            cleanUp();
        }
    }

    @Test
    void 탈퇴한_사람의_글은_피드에서_빠진다() throws Exception {
        write(bob, "곧 탈퇴");
        mockMvc.perform(post("/api/v1/members/me/withdraw").header("Authorization", "Bearer " + bob)
                .contentType(MediaType.APPLICATION_JSON).content("{\"password\":\"secret123\"}"));
        String feed = mockMvc.perform(get("/api/v1/posts/feed").param("size", "50"))
                .andReturn().getResponse().getContentAsString();
        List<String> texts = JsonPath.read(feed, "$.data.posts[*].text");
        assertThat(texts).doesNotContain("곧 탈퇴");
    }

    // 파일은 커밋 뒤에 지워지므로 이 테스트만 실제로 커밋한다 (탈퇴까지 하므로 다른 테스트에 보이지 않는다)
    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void 탈퇴하면_글_사진_파일도_지우고_실패하면_그대로_둔다() throws Exception {
        String token = tokenOf("leaver-p");
        String photoUrl = JsonPath.read(write(token, "곧 떠나요", photo(1)).andReturn().getResponse().getContentAsString(),
                "$.data.photos[0]");
        withdraw(token, "wrong999").andExpect(status().isBadRequest());
        mockMvc.perform(get(photoUrl)).andExpect(status().isOk());

        withdraw(token, "secret123").andExpect(status().isOk());
        mockMvc.perform(get(photoUrl)).andExpect(status().isNotFound());
        assertThat(jdbcTemplate.queryForObject("SELECT COUNT(*) FROM post_images WHERE url = ?", Integer.class, photoUrl))
                .isZero();
        cleanUp();
    }

    // 커밋한 것 정리: 다른 테스트의 글 · 회원 수에 섞이지 않게
    private void cleanUp() throws Exception {
        withdraw(alice, "secret123");
        withdraw(bob, "secret123");
        jdbcTemplate.update("DELETE FROM posts WHERE text IN ('곧 떠나요', '사진 글')");
        jdbcTemplate.update("DELETE FROM members WHERE status = 'WITHDRAWN'");
    }

    private ResultActions withdraw(String token, String password) throws Exception {
        return mockMvc.perform(post("/api/v1/members/me/withdraw").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content("{\"password\":\"" + password + "\"}"));
    }
}
