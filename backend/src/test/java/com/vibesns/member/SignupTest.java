package com.vibesns.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.vibesns.support.ApiTestSupport;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

/** T36 회원가입: 화면과 같은 규칙, 중복 차단, 비밀번호는 해시로만 저장 */
class SignupTest extends ApiTestSupport {

    private static final String PASSWORD = "secret123";

    private org.springframework.test.web.servlet.ResultActions signup(String body) throws Exception {
        return mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON).content(body));
    }

    @Test
    void 가입하면_회원_정보를_돌려주고_비밀번호는_해시로만_저장한다() throws Exception {
        signup(json("newbie", "새내기", PASSWORD))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.handle").value("newbie"))
                .andExpect(jsonPath("$.data.name").value("새내기"))
                .andExpect(jsonPath("$.data.id").value(org.hamcrest.Matchers.startsWith("m-")))
                .andExpect(jsonPath("$.data.password").doesNotExist())
                .andExpect(jsonPath("$.data.passwordHash").doesNotExist());

        String stored = jdbcTemplate.queryForObject("SELECT password_hash FROM members WHERE handle = 'newbie'", String.class);
        assertThat(stored).isNotEqualTo(PASSWORD).startsWith("$2");
    }

    @Test
    void 이미_있는_아이디는_409_HANDLE_TAKEN() throws Exception {
        signup(json("twice", "하나", PASSWORD)).andExpect(status().isCreated());
        signup(json("twice", "둘", PASSWORD))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error.code").value("HANDLE_TAKEN"))
                .andExpect(jsonPath("$.error.fieldErrors.handle").value("이미 쓰는 아이디예요."));
    }

    @Test
    void 예약된_아이디는_가입할_수_없다() throws Exception {
        signup(json("minji", "민지", PASSWORD)).andExpect(status().isConflict());
    }

    @Test
    void 형식이_틀리면_항목별_안내와_함께_400() throws Exception {
        signup(json("1abc", "", "short"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_INPUT"))
                .andExpect(jsonPath("$.error.fieldErrors.handle").exists())
                .andExpect(jsonPath("$.error.fieldErrors.name").value("이름을 입력해 주세요."))
                .andExpect(jsonPath("$.error.fieldErrors.password").value("비밀번호는 8~64자여야 해요."));
        signup(json("good-id", "이름", "onlyletters"))
                .andExpect(jsonPath("$.error.fieldErrors.password").value("영문과 숫자를 모두 넣어 주세요."));
        signup(json("bad--id", "이름", PASSWORD))
                .andExpect(jsonPath("$.error.fieldErrors.handle").value("하이픈(-)은 끝에 오거나 두 번 연속 쓸 수 없어요."));

        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM members WHERE status <> 'EXAMPLE'", Integer.class);
        assertThat(count).isZero();
    }

    @Test
    void 아이디_중복_확인() throws Exception {
        signup(json("taken-id", "있음", PASSWORD));
        mockMvc.perform(get("/api/v1/auth/handle-available").param("handle", "taken-id"))
                .andExpect(jsonPath("$.data.available").value(false));
        mockMvc.perform(get("/api/v1/auth/handle-available").param("handle", "free-id"))
                .andExpect(jsonPath("$.data.available").value(true));
        mockMvc.perform(get("/api/v1/auth/handle-available").param("handle", "X"))
                .andExpect(jsonPath("$.data.available").value(false));
    }

    @Test
    void 약관에_동의하지_않으면_가입되지_않는다() throws Exception {
        for (String agree : new String[] {"false", "null"}) {
            mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"handle\":\"no-agree\",\"name\":\"N\",\"password\":\"secret123\",\"agreeTerms\":" + agree + "}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.fieldErrors.agreeTerms").value("약관에 동의해 주세요."));
        }
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM members WHERE handle = 'no-agree'", Integer.class);
        assertThat(count).isZero();
    }

    @Test
    void 숫자_꼬리가_붙은_아이디는_사이트_주소와_겹쳐서_막는다() throws Exception {
        for (String handle : new String[] {"bunny-2", "my-shop-10"}) {
            signup(json(handle, "이름", PASSWORD)).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.fieldErrors.handle").value("‘-숫자’로 끝나는 아이디는 쓸 수 없어요."));
        }
        signup(json("bunny2", "이름", PASSWORD)).andExpect(status().isCreated());
        signup(json("bunny-2b", "이름", PASSWORD)).andExpect(status().isCreated());
    }

    @Test
    void 비밀번호는_72바이트까지() throws Exception {
        // 한글은 3바이트: 영문 · 숫자 3자 + 한글 23자 = 72바이트
        signup(json("longpw", "이름", "a12" + "가".repeat(23))).andExpect(status().isCreated());
        signup(json("toolong", "이름", "a1" + "가".repeat(24))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fieldErrors.password").value("비밀번호가 너무 길어요. 한글 · 이모지를 줄여 주세요."));
    }
}
