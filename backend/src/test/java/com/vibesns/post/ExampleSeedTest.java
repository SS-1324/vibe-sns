package com.vibesns.post;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** T43 예시 회원 · 글 (Flyway V3 시드) */
class ExampleSeedTest extends ApiTestSupport {

    @Test
    void 비밀번호를_정하지_않으면_예시_회원은_로그인할_수_없다() throws Exception {
        for (String password : new String[] {"!example-no-login", "secret123"}) {
            mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"handle\":\"haneul\",\"password\":\"%s\"}".formatted(password)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.error.code").value("LOGIN_FAILED"));
        }
    }

    @Test
    void 예시_회원은_화면이_쓰던_이름표로_보인다() throws Exception {
        mockMvc.perform(get("/api/v1/members/minji"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("minji"))
                .andExpect(jsonPath("$.data.avatar").value("/mock/avatars/minji.svg"));
        mockMvc.perform(get("/api/v1/members/nobody")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/members"))
                .andExpect(jsonPath("$.data[?(@.id == 'haneul')]").exists())
                .andExpect(jsonPath("$.data.length()").value(6));
    }

    @Test
    void 예시_글은_이름표_영상_예시_숫자를_그대로_가진다() throws Exception {
        mockMvc.perform(get("/api/v1/posts/post-2"))
                .andExpect(jsonPath("$.data.id").value("post-2"))
                .andExpect(jsonPath("$.data.authorId").value("jiho"))
                .andExpect(jsonPath("$.data.video.duration").value("0:42"))
                .andExpect(jsonPath("$.data.likes").value(87));
        mockMvc.perform(get("/api/v1/posts/post-3")).andExpect(jsonPath("$.data.photos.length()").value(16));
        mockMvc.perform(get("/api/v1/posts/post-11")).andExpect(jsonPath("$.data.quoteOf").value("post-2"));
        // 예시 리포스트: 도윤이 post-4를 리포스트
        mockMvc.perform(get("/api/v1/posts/feed").param("author", "doyun"))
                .andExpect(jsonPath("$.data.items[0].kind").value("REPOST"))
                .andExpect(jsonPath("$.data.items[0].postId").value("post-4"))
                .andExpect(jsonPath("$.data.items[0].actorId").value("doyun"));
    }

    @Test
    void 예시_글에도_좋아요를_누를_수_있다() throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json("seed-fan", "Fan", "secret123")));
        String token = JsonPath.read(mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"seed-fan\",\"password\":\"secret123\"}")).andReturn().getResponse()
                .getContentAsString(), "$.data.accessToken");
        mockMvc.perform(put("/api/v1/posts/post-1/like").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.data.count").value(129))
                .andExpect(jsonPath("$.data.active").value(true));
    }

    @Test
    void 글_검색은_예시_글까지_찾고_특수문자는_글자_그대로_본다() throws Exception {
        // "점프하는 고양이 게임"은 post-10 (지호), 그 글을 인용한 post-11에는 "고양이"가 없다
        mockMvc.perform(get("/api/v1/posts/search").param("q", "고양이"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].authorId").value("jiho"));
        mockMvc.perform(get("/api/v1/posts/search").param("q", "%")).andExpect(jsonPath("$.data.length()").value(0));
        mockMvc.perform(get("/api/v1/posts/search").param("q", " ")).andExpect(jsonPath("$.data.length()").value(0));
        mockMvc.perform(get("/api/v1/posts/search").param("q", "가".repeat(51))).andExpect(status().isBadRequest());
    }
}
