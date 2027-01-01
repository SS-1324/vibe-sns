package com.vibesns.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/** T54 탈퇴: 틀린 횟수도 잠금에 센다 */
class WithdrawTest extends ApiTestSupport {

    private static final String PASSWORD = "secret123";

    private String token;
    private Cookie refresh;
    private String memberId;

    @BeforeEach
    void joinAndLogin() throws Exception {
        signup("me-user");
        signup("other-user");
        MvcResult result = login("me-user", PASSWORD).andReturn();
        token = JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
        memberId = JsonPath.read(result.getResponse().getContentAsString(), "$.data.member.id");
        refresh = result.getResponse().getCookie("vibe_rt");
    }

    private void signup(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, "이름", PASSWORD))).andExpect(status().isCreated());
    }

    private ResultActions login(String handle, String password) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"%s\",\"password\":\"%s\"}".formatted(handle, password)));
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder builder,
                               String body) throws Exception {
        return mockMvc.perform(builder.header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void 탈퇴할_때_틀린_횟수도_잠금에_센다() throws Exception {
        for (int i = 0; i < 4; i++) {
            send(post("/api/v1/members/me/withdraw"), "{\"password\":\"wrong999\"}")
                    .andExpect(jsonPath("$.error.fieldErrors.password").exists());
        }
        send(post("/api/v1/members/me/withdraw"), "{\"password\":\"wrong999\"}").andExpect(status().isLocked());
        send(post("/api/v1/members/me/withdraw"), "{\"password\":\"secret123\"}").andExpect(status().isLocked());
        login("me-user", PASSWORD).andExpect(jsonPath("$.error.code").value("ACCOUNT_LOCKED"));
    }
}
