package com.vibesns.notification;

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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** T45 알림 */
class NotificationTest extends ApiTestSupport {

    private String alice;
    private String aliceId;
    private String bob;
    private String bobId;
    private String alicePost;

    @BeforeEach
    void users() throws Exception {
        alice = tokenOf("alice-n");
        bob = tokenOf("bob-n");
        aliceId = idOf(alice);
        bobId = idOf(bob);
        alicePost = JsonPath.read(mockMvc.perform(multipart("/api/v1/posts").param("text", "hi")
                .header("Authorization", "Bearer " + alice)).andReturn().getResponse().getContentAsString(), "$.data.id");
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
        return JsonPath.read(mockMvc.perform(get("/api/v1/members/me").header("Authorization", "Bearer " + token))
                .andReturn().getResponse().getContentAsString(), "$.data.id");
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", "Bearer " + token);
    }

    @Test
    void 좋아요_리포스트_인용_팔로우가_알림이_되고_안_읽은_수가_보인다() throws Exception {
        mockMvc.perform(as(bob, put("/api/v1/posts/" + alicePost + "/like")));
        mockMvc.perform(as(bob, put("/api/v1/posts/" + alicePost + "/like"))); // 두 번 눌러도 알림은 하나
        mockMvc.perform(as(bob, put("/api/v1/posts/" + alicePost + "/repost")));
        String quote = JsonPath.read(mockMvc.perform(multipart("/api/v1/posts").param("quoteOf", alicePost).header("Authorization", "Bearer " + bob))
                .andReturn().getResponse().getContentAsString(), "$.data.id");
        mockMvc.perform(as(bob, put("/api/v1/follows/" + aliceId)));

        mockMvc.perform(as(alice, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.data.count").value(4));
        mockMvc.perform(as(alice, get("/api/v1/notifications")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(4))
                .andExpect(jsonPath("$.data[0].type").value("follow"))
                .andExpect(jsonPath("$.data[0].actorId").value(bobId))
                .andExpect(jsonPath("$.data[0].target.type").value("user"))
                .andExpect(jsonPath("$.data[1].type").value("quote"))
                .andExpect(jsonPath("$.data[1].target.id").value(quote))
                .andExpect(jsonPath("$.data[2].type").value("repost"))
                .andExpect(jsonPath("$.data[3].type").value("like"))
                .andExpect(jsonPath("$.data[3].target.id").value(alicePost))
                .andExpect(jsonPath("$.data[3].read").value(false));
        // 다른 사람은 보지 못한다
        mockMvc.perform(as(bob, get("/api/v1/notifications"))).andExpect(jsonPath("$.data.length()").value(0));
        mockMvc.perform(get("/api/v1/notifications")).andExpect(status().isUnauthorized());
    }

    @Test
    void 자기_자신에게는_알림을_만들지_않고_취소하면_지운다() throws Exception {
        mockMvc.perform(as(alice, put("/api/v1/posts/" + alicePost + "/like")));
        mockMvc.perform(as(alice, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.data.count").value(0));

        mockMvc.perform(as(bob, put("/api/v1/posts/" + alicePost + "/like")));
        mockMvc.perform(as(bob, put("/api/v1/follows/" + aliceId)));
        mockMvc.perform(as(bob, delete("/api/v1/posts/" + alicePost + "/like")));
        mockMvc.perform(as(bob, delete("/api/v1/follows/" + aliceId)));
        mockMvc.perform(as(alice, get("/api/v1/notifications"))).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void 모두_읽으면_안_읽은_수가_0이_된다() throws Exception {
        mockMvc.perform(as(bob, put("/api/v1/posts/" + alicePost + "/like")));
        mockMvc.perform(as(alice, post("/api/v1/notifications/read-all"))).andExpect(jsonPath("$.data.count").value(0));
        mockMvc.perform(as(alice, get("/api/v1/notifications"))).andExpect(jsonPath("$.data[0].read").value(true));
    }

    @Test
    void 끈_종류는_목록과_안_읽은_수에서_빠진다() throws Exception {
        mockMvc.perform(as(bob, put("/api/v1/posts/" + alicePost + "/like")));
        mockMvc.perform(as(bob, put("/api/v1/follows/" + aliceId)));
        mockMvc.perform(as(alice, put("/api/v1/notifications/settings")).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"muted\":[\"like\",\"theme_sale\"]}"))
                .andExpect(jsonPath("$.data.muted.length()").value(2));
        mockMvc.perform(as(alice, get("/api/v1/notifications/settings"))).andExpect(jsonPath("$.data.muted[0]").value("like"));
        mockMvc.perform(as(alice, get("/api/v1/notifications")))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].type").value("follow"));
        mockMvc.perform(as(alice, get("/api/v1/notifications/unread-count"))).andExpect(jsonPath("$.data.count").value(1));

        mockMvc.perform(as(alice, put("/api/v1/notifications/settings")).contentType(MediaType.APPLICATION_JSON)
                .content("{\"muted\":[\"spam\"]}")).andExpect(status().isBadRequest());
    }
}
