package com.vibesns.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.util.Date;
import org.springframework.beans.factory.annotation.Value;
import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import jakarta.servlet.http.Cookie;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/** T37 로그인 · 토큰 · 로그아웃 */
class LoginTest extends ApiTestSupport {

    private static final String HANDLE = "login-user";
    private static final String PASSWORD = "secret123";

    @Value("${jwt.secret}")
    private String jwtSecret;

    @BeforeEach
    void join() throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(HANDLE, "로그인", PASSWORD))).andExpect(status().isCreated());
    }

    private ResultActions login(String handle, String password) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"handle":"%s","password":"%s"}""".formatted(handle, password)));
    }

    private static Cookie refreshCookie(MvcResult result) {
        return result.getResponse().getCookie("vibe_rt");
    }

    @Test
    void 로그인하면_access_token은_본문으로_refresh_token은_HttpOnly_쿠키로_준다() throws Exception {
        MvcResult result = login(HANDLE, PASSWORD)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isString())
                .andExpect(jsonPath("$.data.member.handle").value(HANDLE))
                .andExpect(jsonPath("$.data.refreshToken").doesNotExist())
                .andExpect(cookie().httpOnly("vibe_rt", true))
                .andExpect(header().string("Set-Cookie", Matchers.containsString("SameSite=Strict")))
                .andReturn();

        String token = JsonPath.read(result.getResponse().getContentAsString(), "$.data.accessToken");
        mockMvc.perform(get("/api/v1/members/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.handle").value(HANDLE));

        // DB에는 원문이 아니라 해시만 있다
        String raw = refreshCookie(result).getValue();
        Integer rawStored = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM refresh_tokens WHERE token_hash = ?", Integer.class, raw);
        assertThat(rawStored).isZero();
    }

    @Test
    void 없는_아이디와_틀린_비밀번호는_같은_안내() throws Exception {
        String wrongPassword = login(HANDLE, "wrong1234").andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        String noSuchUser = login("nobody-here", PASSWORD).andExpect(status().isUnauthorized())
                .andReturn().getResponse().getContentAsString();
        assertThat(wrongPassword).isEqualTo(noSuchUser).contains("LOGIN_FAILED");
    }

    @Test
    void 비밀번호를_5번_틀리면_잠기고_맞는_비밀번호도_거절한다() throws Exception {
        for (int i = 0; i < 4; i++) {
            login(HANDLE, "wrong1234").andExpect(jsonPath("$.error.code").value("LOGIN_FAILED"));
        }
        login(HANDLE, "wrong1234").andExpect(status().isLocked())
                .andExpect(jsonPath("$.error.code").value("ACCOUNT_LOCKED"));
        login(HANDLE, PASSWORD).andExpect(jsonPath("$.error.code").value("ACCOUNT_LOCKED"));
    }

    @Test
    void 성공하면_실패_횟수가_초기화된다() throws Exception {
        for (int i = 0; i < 4; i++) login(HANDLE, "wrong1234");
        login(HANDLE, PASSWORD).andExpect(status().isOk());
        login(HANDLE, "wrong1234").andExpect(jsonPath("$.error.code").value("LOGIN_FAILED"));
    }

    @Test
    void 재발급하면_새_쿠키를_주고_한_번_쓴_refresh_token은_다시_못_쓴다() throws Exception {
        Cookie first = refreshCookie(login(HANDLE, PASSWORD).andReturn());

        MvcResult refreshed = mockMvc.perform(post("/api/v1/auth/refresh").cookie(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isString())
                .andExpect(jsonPath("$.data.member.handle").value(HANDLE))
                .andReturn();
        assertThat(refreshCookie(refreshed).getValue()).isNotEqualTo(first.getValue());

        mockMvc.perform(post("/api/v1/auth/refresh").cookie(first))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("REFRESH_INVALID"))
                // 다른 탭이 방금 받은 새 쿠키를 지우지 않도록, 실패 응답은 쿠키를 건드리지 않는다 (T52)
                .andExpect(cookie().doesNotExist("vibe_rt"));
    }

    @Test
    void 쿠키_없이_재발급하면_오류가_아니라_빈_응답() throws Exception {
        mockMvc.perform(post("/api/v1/auth/refresh"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data").doesNotExist());
    }

    @Test
    void 로그아웃하면_그_refresh_token으로_재발급할_수_없다() throws Exception {
        Cookie rt = refreshCookie(login(HANDLE, PASSWORD).andReturn());
        mockMvc.perform(post("/api/v1/auth/logout").cookie(rt))
                .andExpect(status().isOk())
                .andExpect(cookie().maxAge("vibe_rt", 0));
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(rt)).andExpect(status().isUnauthorized());
    }

    @Test
    void 토큰_없이_내_정보를_부르면_401_위조_토큰도_401() throws Exception {
        mockMvc.perform(get("/api/v1/members/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("AUTH_REQUIRED"));
        mockMvc.perform(get("/api/v1/members/me").header("Authorization", "Bearer not.a.jwt"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("TOKEN_INVALID"));
    }

    @Test
    void 만료되거나_틀린_토큰이면_공개_조회도_401로_답해_화면이_재발급하게_한다() throws Exception {
        String expired = Jwts.builder().subject("1").expiration(new Date(System.currentTimeMillis() - 1000))
                .signWith(Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret))).compact();
        mockMvc.perform(get("/api/v1/posts/feed").header("Authorization", "Bearer " + expired))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("TOKEN_EXPIRED"));
        mockMvc.perform(get("/api/v1/posts/feed").param("following", "true").header("Authorization", "Bearer " + expired))
                .andExpect(jsonPath("$.error.code").value("TOKEN_EXPIRED"));
        mockMvc.perform(get("/api/v1/posts/feed").header("Authorization", "Bearer not.a.jwt"))
                .andExpect(jsonPath("$.error.code").value("TOKEN_INVALID"));
        mockMvc.perform(get("/api/v1/posts/feed")).andExpect(status().isOk());

        // 재발급 · 로그인은 만료된 토큰이 붙어 와도 된다
        Cookie rt = refreshCookie(login(HANDLE, PASSWORD).andReturn());
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(rt).header("Authorization", "Bearer " + expired))
                .andExpect(status().isOk());
    }
}
