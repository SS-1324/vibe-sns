package com.vibesns.theme;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.support.ApiTestSupport;
import com.vibesns.theme.service.ThemeDesignSanitizer;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** T46 테마 마켓 · 받기 · 구매(가짜) · 적용 · 프리미엄 */
class ThemeTest extends ApiTestSupport {

    @Autowired
    private ThemeDesignSanitizer sanitizer;

    @Autowired
    private com.vibesns.theme.service.ThemeService themeService;

    private String alice;

    @BeforeEach
    void user() throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json("alice-t", "alice", "secret123")));
        alice = JsonPath.read(mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"alice-t\",\"password\":\"secret123\"}")).andReturn().getResponse()
                .getContentAsString(), "$.data.accessToken");
    }

    private MockHttpServletRequestBuilder as(MockHttpServletRequestBuilder request) {
        return request.header("Authorization", "Bearer " + alice).contentType(MediaType.APPLICATION_JSON);
    }

    @Test
    void 마켓에는_심사를_통과한_8개만_인기순으로_나온다() throws Exception {
        mockMvc.perform(get("/api/v1/themes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(8))
                .andExpect(jsonPath("$.data[0].id").value("lavender-mist"))
                .andExpect(jsonPath("$.data[?(@.id == 'glitch')]").doesNotExist());
        mockMvc.perform(get("/api/v1/themes").param("category", "paid"))
                .andExpect(jsonPath("$.data[*].price").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.greaterThan(0))));
        mockMvc.perform(get("/api/v1/themes/bunny-milk"))
                .andExpect(jsonPath("$.data.creatorId").value("minji"))
                .andExpect(jsonPath("$.data.design.colors.point").exists());
        // 심사 대기 테마는 만든 사람(예시 회원 haneul)만 볼 수 있다
        mockMvc.perform(get("/api/v1/themes/spring-picnic")).andExpect(status().isNotFound());
        // 만든 사람에게는 심사 대기 · 반려 테마와 반려 사유가 보인다
        Long haneul = jdbcTemplate.queryForObject("SELECT member_id FROM members WHERE example_key = 'haneul'", Long.class);
        org.assertj.core.api.Assertions.assertThat(themeService.byCreator("haneul", haneul))
                .anySatisfy(t -> org.assertj.core.api.Assertions.assertThat(t.rejectReason()).contains("대비"))
                .hasSize(3);
        org.assertj.core.api.Assertions.assertThat(themeService.byCreator("haneul", null)).hasSize(1);
        mockMvc.perform(get("/api/v1/templates")).andExpect(jsonPath("$.data.length()").value(4));
        mockMvc.perform(get("/api/v1/plans")).andExpect(jsonPath("$.data.plans[1].maxSites").value(5));
    }

    @Test
    void 디자인_값은_화면과_같은_규칙으로_걸러진다() {
        Map<String, Object> design = sanitizer.sanitize("""
                {"colors":{"point":"red; background:url(x)","text":"#112233"},
                 "font":{"family":"Arial; } body { display:none"},
                 "background":{"image":"https://evil.example/x.png"},
                 "iconStyle":"<script>",
                 "character":"/mock/characters/bear.svg",
                 "navIcons":{"home":"javascript:alert(1)","dm":"/mock/icons/dm.svg","hack":"/mock/icons/x.svg"}}""");
        @SuppressWarnings("unchecked")
        Map<String, Object> colors = (Map<String, Object>) design.get("colors");
        assertThat(colors.get("point")).isEqualTo("#6D5BFF");
        assertThat(colors.get("text")).isEqualTo("#112233");
        assertThat(((Map<?, ?>) design.get("font")).get("family")).asString().startsWith("-apple-system");
        assertThat(((Map<?, ?>) design.get("background")).get("image")).isNull();
        assertThat(design.get("iconStyle")).isEqualTo("line");
        assertThat(design.get("character")).isEqualTo("/mock/characters/bear.svg");
        assertThat(design.get("navIcons")).isEqualTo(Map.of("dm", "/mock/icons/dm.svg"));
        assertThat(sanitizer.sanitize("not json").get("iconStyle")).isEqualTo("line");
    }

    @Test
    void 받은_테마만_적용할_수_있고_유료는_구매가_필요하다() throws Exception {
        mockMvc.perform(as(get("/api/v1/members/me/themes")))
                .andExpect(jsonPath("$.data.plan").value("free"))
                .andExpect(jsonPath("$.data.appliedId").value("default"))
                .andExpect(jsonPath("$.data.ownedIds.length()").value(0));

        mockMvc.perform(as(put("/api/v1/members/me/applied-theme")).content("{\"themeId\":\"bunny-milk\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("THEME_NOT_OWNED"));
        // 유료 테마는 결제 방법이 있어야 한다
        mockMvc.perform(as(post("/api/v1/members/me/themes/bunny-milk"))).andExpect(status().isBadRequest());
        mockMvc.perform(as(post("/api/v1/members/me/themes/bunny-milk")).content("{\"method\":\"card\"}"))
                .andExpect(jsonPath("$.data.ownedIds[0]").value("bunny-milk"));
        mockMvc.perform(as(post("/api/v1/members/me/themes/bunny-milk")).content("{\"method\":\"card\"}"))
                .andExpect(jsonPath("$.data.ownedIds.length()").value(1)); // 두 번 사도 한 번
        mockMvc.perform(as(post("/api/v1/members/me/themes/midnight"))) // 무료는 결제 없이
                .andExpect(jsonPath("$.data.ownedIds.length()").value(2));
        mockMvc.perform(as(post("/api/v1/members/me/themes/glitch")).content("{\"method\":\"card\"}"))
                .andExpect(status().isNotFound()); // 반려된 테마

        mockMvc.perform(as(put("/api/v1/members/me/applied-theme")).content("{\"themeId\":\"bunny-milk\"}"))
                .andExpect(jsonPath("$.data.appliedId").value("bunny-milk"))
                .andExpect(jsonPath("$.data.appliedName").value("토끼 우유"))
                .andExpect(jsonPath("$.data.appliedDesign.colors.point").exists());
        mockMvc.perform(as(put("/api/v1/members/me/applied-theme")).content("{\"themeId\":null}"))
                .andExpect(jsonPath("$.data.appliedId").value("default"));

        Integer paid = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM payments WHERE item_type = 'theme' AND item_id = 'bunny-milk'", Integer.class);
        assertThat(paid).isEqualTo(1);
        mockMvc.perform(get("/api/v1/themes/bunny-milk")).andExpect(jsonPath("$.data.sales").value(2141));
    }

    @Test
    void 프리미엄은_가짜_결제로_시작하고_무료로_되돌릴_수_있다() throws Exception {
        mockMvc.perform(as(post("/api/v1/members/me/plan/premium")).content("{\"method\":\"bitcoin\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(post("/api/v1/members/me/plan/premium")).content("{\"method\":\"easy\"}"))
                .andExpect(jsonPath("$.data.plan").value("premium"));
        mockMvc.perform(as(delete("/api/v1/members/me/plan/premium"))).andExpect(jsonPath("$.data.plan").value("free"));
        mockMvc.perform(get("/api/v1/members/me/themes")).andExpect(status().isUnauthorized());
    }
}
