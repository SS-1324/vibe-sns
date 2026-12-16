package com.vibesns.follow;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** T44 팔로우 */
class FollowTest extends ApiTestSupport {

    private String alice;
    private String aliceId;
    private String bob;
    private String bobId;

    @BeforeEach
    void users() throws Exception {
        alice = tokenOf("alice-f");
        bob = tokenOf("bob-f");
        aliceId = idOf(alice);
        bobId = idOf(bob);
    }

    private String tokenOf(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, handle, "secret123")));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"%s\",\"password\":\"secret123\"}".formatted(handle)))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    private String idOf(String token) throws Exception {
        String body = mockMvc.perform(get("/api/v1/members/me").header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.id");
    }

    private String edge(String from, String to) {
        return "$.data[?(@.from == '%s' && @.to == '%s')]".formatted(from, to);
    }

    @Test
    void 예시_팔로우_12개가_서버에_있다() throws Exception {
        mockMvc.perform(get("/api/v1/follows"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(12))
                .andExpect(jsonPath(edge("haneul", "minji")).exists())
                .andExpect(jsonPath(edge("pixelbear", "minji")).exists());
    }

    @Test
    void 팔로우는_한_번만_세고_취소할_수_있다() throws Exception {
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(put("/api/v1/follows/" + bobId).header("Authorization", "Bearer " + alice))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.following").value(true))
                    .andExpect(jsonPath("$.data.followers").value(1));
        }
        mockMvc.perform(get("/api/v1/follows")).andExpect(jsonPath(edge(aliceId, bobId)).exists());
        // 예시 회원도 팔로우할 수 있다 (minji의 팔로워: haneul · doyun · sora · pixelbear + alice)
        mockMvc.perform(put("/api/v1/follows/minji").header("Authorization", "Bearer " + alice))
                .andExpect(jsonPath("$.data.followers").value(5));

        mockMvc.perform(delete("/api/v1/follows/" + bobId).header("Authorization", "Bearer " + alice))
                .andExpect(jsonPath("$.data.following").value(false))
                .andExpect(jsonPath("$.data.followers").value(0));
        mockMvc.perform(get("/api/v1/follows")).andExpect(jsonPath(edge(aliceId, bobId)).doesNotExist());
    }

    @Test
    void 자기_자신_없는_회원_로그인_없이는_팔로우할_수_없다() throws Exception {
        mockMvc.perform(put("/api/v1/follows/" + aliceId).header("Authorization", "Bearer " + alice))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("SELF_FOLLOW"));
        mockMvc.perform(put("/api/v1/follows/m-999999").header("Authorization", "Bearer " + alice))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/v1/follows/" + bobId)).andExpect(status().isUnauthorized());
    }

    @Test
    void 팔로잉_피드에는_나와_내가_팔로우한_사람만_나온다() throws Exception {
        String carol = tokenOf("carol-f");
        for (String token : new String[] {alice, bob, carol}) {
            mockMvc.perform(multipart("/api/v1/posts").param("text", "hello").header("Authorization", "Bearer " + token))
                    .andExpect(status().isCreated());
        }
        mockMvc.perform(put("/api/v1/follows/" + bobId).header("Authorization", "Bearer " + alice));

        String body = mockMvc.perform(get("/api/v1/posts/feed").param("following", "true").param("size", "50")
                        .header("Authorization", "Bearer " + alice))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        java.util.List<String> actors = JsonPath.read(body, "$.data.items[*].actorId");
        org.assertj.core.api.Assertions.assertThat(actors).containsOnly(aliceId, bobId).contains(aliceId, bobId);

        mockMvc.perform(get("/api/v1/posts/feed").param("following", "true")).andExpect(status().isUnauthorized());
    }

    @Test
    void 탈퇴하면_팔로우_관계가_지워진다() throws Exception {
        mockMvc.perform(put("/api/v1/follows/" + bobId).header("Authorization", "Bearer " + alice));
        mockMvc.perform(post("/api/v1/members/me/withdraw").contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\":\"secret123\"}").header("Authorization", "Bearer " + alice));
        Integer rows = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM follows WHERE follower_id = ?", Integer.class,
                Long.valueOf(aliceId.substring(2)));
        org.assertj.core.api.Assertions.assertThat(rows).isZero();
    }
}
