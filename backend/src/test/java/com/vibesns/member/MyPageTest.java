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

/** T38 마이페이지: 프로필 편집 · 아이디 변경 · 비밀번호 변경 · 탈퇴 · 다른 사람 프로필 */
class MyPageTest extends ApiTestSupport {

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
    void 이름과_소개를_바꾸면_내_정보와_공개_프로필에_반영된다() throws Exception {
        send(patch("/api/v1/members/me"), "{\"name\":\"새 이름\",\"bio\":\"안녕하세요\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("새 이름"))
                .andExpect(jsonPath("$.data.bio").value("안녕하세요"));
        mockMvc.perform(get("/api/v1/members/" + memberId))
                .andExpect(jsonPath("$.data.name").value("새 이름"));
        send(patch("/api/v1/members/me"), "{\"name\":\"  \",\"bio\":\"\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fieldErrors.name").exists());
        send(patch("/api/v1/members/me"), "{\"name\":\"이름\",\"bio\":\"" + "가".repeat(161) + "\"}")
                .andExpect(jsonPath("$.error.fieldErrors.bio").exists());
    }

    @Test
    void 아이디를_바꾸면_새_아이디로_로그인하고_남의_아이디는_막는다() throws Exception {
        send(patch("/api/v1/members/me/handle"), "{\"handle\":\"other-user\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("HANDLE_TAKEN"));
        send(patch("/api/v1/members/me/handle"), "{\"handle\":\"me-user\"}")
                .andExpect(jsonPath("$.error.code").value("SAME_HANDLE"));
        send(patch("/api/v1/members/me/handle"), "{\"handle\":\"renamed\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.handle").value("renamed"))
                .andExpect(jsonPath("$.data.id").value(memberId));
        login("renamed", PASSWORD).andExpect(status().isOk());
        login("me-user", PASSWORD).andExpect(status().isUnauthorized());
    }

    @Test
    void 비밀번호를_바꾸면_다른_기기는_로그아웃되고_지금_기기는_새_토큰을_받는다() throws Exception {
        Cookie otherDevice = login("me-user", PASSWORD).andReturn().getResponse().getCookie("vibe_rt");

        send(patch("/api/v1/members/me/password"), "{\"currentPassword\":\"wrong999\",\"newPassword\":\"newpass123\"}")
                .andExpect(jsonPath("$.error.code").value("WRONG_PASSWORD"))
                .andExpect(jsonPath("$.error.fieldErrors.currentPassword").exists());

        MvcResult changed = send(patch("/api/v1/members/me/password"),
                "{\"currentPassword\":\"secret123\",\"newPassword\":\"newpass123\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isString())
                .andExpect(cookie().httpOnly("vibe_rt", true))
                .andReturn();
        Cookie thisDevice = changed.getResponse().getCookie("vibe_rt");

        mockMvc.perform(post("/api/v1/auth/refresh").cookie(otherDevice)).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(refresh)).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(thisDevice)).andExpect(status().isOk());
        login("me-user", PASSWORD).andExpect(status().isUnauthorized());
        login("me-user", "newpass123").andExpect(status().isOk());
    }

    @Test
    void 지금_비밀번호를_틀린_횟수도_잠금에_센다() throws Exception {
        for (int i = 0; i < 4; i++) login("me-user", "wrong999");
        send(patch("/api/v1/members/me/password"), "{\"currentPassword\":\"wrong999\",\"newPassword\":\"newpass123\"}")
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.error.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    void 탈퇴하면_같은_아이디_비밀번호로_로그인할_수_없고_아이디는_풀린다() throws Exception {
        send(post("/api/v1/members/me/withdraw"), "{\"password\":\"wrong999\"}")
                .andExpect(jsonPath("$.error.code").value("WRONG_PASSWORD"));
        send(post("/api/v1/members/me/withdraw"), "{\"password\":\"secret123\"}")
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge("vibe_rt", 0));

        login("me-user", PASSWORD).andExpect(jsonPath("$.error.code").value("LOGIN_FAILED"));
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(refresh)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/members/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/members/" + memberId)).andExpect(status().isNotFound());
        String name = jdbcTemplate.queryForObject("SELECT name FROM members WHERE member_id = ?", String.class,
                Long.valueOf(memberId.substring(2)));
        assertThat(name).isEqualTo("탈퇴한 사용자");
        signup("me-user");
    }

    @Test
    void 없는_프로필은_404() throws Exception {
        mockMvc.perform(get("/api/v1/members/m-99999")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/members/nobody")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/members/m-abc")).andExpect(status().isNotFound());
    }

    @Test
    void 아이디와_비밀번호를_바꿀_때도_같은_규칙으로_막는다() throws Exception {
        send(patch("/api/v1/members/me/handle"), "{\"handle\":\"bunny-2\"}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fieldErrors.handle").value("‘-숫자’로 끝나는 아이디는 쓸 수 없어요."));
        send(patch("/api/v1/members/me/password"),
                "{\"currentPassword\":\"secret123\",\"newPassword\":\"a1" + "가".repeat(24) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fieldErrors.newPassword").value("비밀번호가 너무 길어요. 한글 · 이모지를 줄여 주세요."));
    }
}
