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

/** T55 회원 검색 */
class MemberSearchTest extends ApiTestSupport {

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
    void 회원_검색은_이름과_아이디로_찾고_가입_순서와_상관없다() throws Exception {
        jdbcTemplate.batchUpdate("INSERT INTO members (handle, password_hash, name) VALUES (?, 'x', '많은 회원')",
                java.util.stream.IntStream.rangeClosed(1, 210).mapToObj(i -> new Object[] {"bulk" + i}).toList());
        signup("late-comer");
        mockMvc.perform(get("/api/v1/members").param("q", "LATE-c"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].handle").value("late-comer"));
        mockMvc.perform(get("/api/v1/members").param("q", "많은")).andExpect(jsonPath("$.data.length()").value(50));
        // %와 _는 글자 그대로 찾는다
        mockMvc.perform(get("/api/v1/members").param("q", "%")).andExpect(jsonPath("$.data.length()").value(0));
    }
}
