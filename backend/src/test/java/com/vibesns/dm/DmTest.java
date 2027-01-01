package com.vibesns.dm;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** T48 DM: 내 대화만 보이고, 안 읽은 수는 서버 기준 */
class DmTest extends ApiTestSupport {

    private String alice;
    private String aliceId;
    private String bob;
    private String bobId;
    private String carol;

    @BeforeEach
    void users() throws Exception {
        alice = tokenOf("alice-d");
        bob = tokenOf("bob-d");
        carol = tokenOf("carol-d");
        aliceId = idOf(alice);
        bobId = idOf(bob);
    }

    private String tokenOf(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, handle, "secret123")));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"" + handle + "\",\"password\":\"secret123\"}")).andReturn().getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    private String idOf(String token) throws Exception {
        return JsonPath.read(mockMvc.perform(as(token, get("/api/v1/members/me"))).andReturn().getResponse()
                .getContentAsString(), "$.data.id");
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private String send(String token, String to, String kind, String content) throws Exception {
        String body = mockMvc.perform(as(token, post("/api/v1/dm/" + to + "/messages"))
                        .content("{\"kind\":\"" + kind + "\",\"content\":\"" + content + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.id");
    }

    @Test
    void 보낸_메시지가_상대에게_보이고_읽으면_0이_된다() throws Exception {
        String first = send(alice, bobId, "text", "안녕하세요 ");
        send(alice, bobId, "photo", "/mock/photos/p3.svg");
        send(alice, bobId, "post", "post-1");

        mockMvc.perform(as(bob, get("/api/v1/dm")))
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].partner").value(aliceId))
                .andExpect(jsonPath("$.data[0].unread").value(3))
                .andExpect(jsonPath("$.data[0].last.kind").value("post"))
                .andExpect(jsonPath("$.data[0].last.content").value("post-1"));
        mockMvc.perform(as(alice, get("/api/v1/dm"))).andExpect(jsonPath("$.data[0].unread").value(0));

        // 확인용: first 이후의 새 메시지만
        mockMvc.perform(as(bob, get("/api/v1/dm/" + aliceId + "/messages")).param("after", first))
                .andExpect(jsonPath("$.data.messages.length()").value(2));
        mockMvc.perform(as(bob, get("/api/v1/dm/" + aliceId + "/messages")))
                .andExpect(jsonPath("$.data.messages[0].content").value("안녕하세요"))
                .andExpect(jsonPath("$.data.messages[0].sender").value(aliceId))
                .andExpect(jsonPath("$.data.hasMore").value(false));

        mockMvc.perform(as(bob, post("/api/v1/dm/" + aliceId + "/read"))).andExpect(status().isOk());
        mockMvc.perform(as(bob, get("/api/v1/dm"))).andExpect(jsonPath("$.data[0].unread").value(0));

        send(bob, aliceId, "text", "반가워요");
        mockMvc.perform(as(alice, get("/api/v1/dm"))).andExpect(jsonPath("$.data[0].unread").value(1));
    }

    @Test
    void 남의_대화는_볼_수_없다() throws Exception {
        send(alice, bobId, "text", "비밀 이야기");
        // carol이 bob의 id로 들어가도 carol-bob 대화(빈 것)만 보인다
        mockMvc.perform(as(carol, get("/api/v1/dm/" + bobId + "/messages")))
                .andExpect(jsonPath("$.data.messages.length()").value(0));
        mockMvc.perform(as(carol, get("/api/v1/dm"))).andExpect(jsonPath("$.data.length()").value(0));
        mockMvc.perform(get("/api/v1/dm/" + bobId + "/messages")).andExpect(status().isUnauthorized());
    }

    @Test
    void 보낼_수_없는_것은_거절한다() throws Exception {
        mockMvc.perform(as(alice, post("/api/v1/dm/" + bobId + "/messages"))
                        .content("{\"kind\":\"photo\",\"content\":\"https://evil.example/x.png\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(alice, post("/api/v1/dm/" + bobId + "/messages")).content("{\"kind\":\"text\",\"content\":\"   \"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(alice, post("/api/v1/dm/" + bobId + "/messages"))
                        .content("{\"kind\":\"text\",\"content\":\"" + "가".repeat(501) + "\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(alice, post("/api/v1/dm/" + bobId + "/messages")).content("{\"kind\":\"post\",\"content\":\"p-999999\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(as(alice, post("/api/v1/dm/" + aliceId + "/messages")).content("{\"kind\":\"text\",\"content\":\"나\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(alice, post("/api/v1/dm/m-999999/messages")).content("{\"kind\":\"text\",\"content\":\"x\"}"))
                .andExpect(status().isNotFound());
        // 예시 회원에게는 보낼 수 있다 (답장은 없다)
        send(alice, "minji", "text", "테마 잘 쓰고 있어요");
    }

    @Test
    void 확인하는_사이_50개_넘게_와도_이어서_모두_받는다() throws Exception {
        String after = send(alice, bobId, "text", "0");
        for (int i = 1; i <= 60; i++) send(alice, bobId, "text", "" + i);

        String first = mockMvc.perform(as(bob, get("/api/v1/dm/" + aliceId + "/messages")).param("after", after))
                .andExpect(jsonPath("$.data.messages.length()").value(50))
                .andExpect(jsonPath("$.data.messages[0].content").value("1"))
                .andExpect(jsonPath("$.data.hasMore").value(true))
                .andReturn().getResponse().getContentAsString();
        String next = JsonPath.read(first, "$.data.messages[49].id");
        mockMvc.perform(as(bob, get("/api/v1/dm/" + aliceId + "/messages")).param("after", next))
                .andExpect(jsonPath("$.data.messages.length()").value(10))
                .andExpect(jsonPath("$.data.messages[9].content").value("60"))
                .andExpect(jsonPath("$.data.hasMore").value(false));
        // 처음 열 때는 지금처럼 최근 50개
        mockMvc.perform(as(bob, get("/api/v1/dm/" + aliceId + "/messages")))
                .andExpect(jsonPath("$.data.messages[49].content").value("60"))
                .andExpect(jsonPath("$.data.hasMore").value(true));
    }
}
