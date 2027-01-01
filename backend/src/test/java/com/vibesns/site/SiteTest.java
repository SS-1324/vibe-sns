package com.vibesns.site;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

/** T47 웹사이트: 한도 · 프리미엄 템플릿은 서버가 검사, 주소는 아이디를 따라간다 */
class SiteTest extends ApiTestSupport {

    private String alice;
    private String bob;

    @BeforeEach
    void users() throws Exception {
        alice = tokenOf("alice-s");
        bob = tokenOf("bob-s");
    }

    private String tokenOf(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, handle, "secret123")));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"" + handle + "\",\"password\":\"secret123\"}")).andReturn().getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.data.accessToken");
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private String create(String token, String templateId) throws Exception {
        String body = mockMvc.perform(as(token, post("/api/v1/members/me/sites"))
                        .content("{\"templateId\":\"" + templateId + "\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.data.id");
    }

    @Test
    void 무료는_한_개까지_프리미엄_템플릿은_못_쓴다() throws Exception {
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites")).content("{\"templateId\":\"game\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("PREMIUM_TEMPLATE"));
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites")).content("{\"templateId\":\"gallery\"}"))
                .andExpect(jsonPath("$.data.subdomain").value("alice-s"))
                .andExpect(jsonPath("$.data.title").value("alice-s의 영상·그림 갤러리"))
                .andExpect(jsonPath("$.data.published").value(false));
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites")).content("{\"templateId\":\"blog\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("SITE_LIMIT"));
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites")).content("{\"templateId\":\"nope\"}"))
                .andExpect(status().isBadRequest());

        // 프리미엄이 되면 두 번째 사이트(아이디-2)와 프리미엄 템플릿을 쓸 수 있다
        mockMvc.perform(as(alice, post("/api/v1/members/me/plan/premium")).content("{\"method\":\"card\"}"));
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites")).content("{\"templateId\":\"game\"}"))
                .andExpect(jsonPath("$.data.subdomain").value("alice-s-2"));
    }

    @Test
    void 편집_공개_대표_삭제와_다른_사람에게_보이는_범위() throws Exception {
        String id = create(alice, "gallery");
        mockMvc.perform(as(alice, patch("/api/v1/members/me/sites/" + id))
                        .content("{\"title\":\"  내 그림방 \",\"coverImage\":\"/mock/photos/p3.svg\"}"))
                .andExpect(jsonPath("$.data.title").value("내 그림방"))
                .andExpect(jsonPath("$.data.coverImage").value("/mock/photos/p3.svg"));
        mockMvc.perform(as(alice, patch("/api/v1/members/me/sites/" + id))
                        .content("{\"coverImage\":\"https://evil.example/x.png\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(alice, patch("/api/v1/members/me/sites/" + id)).content("{\"title\":\"" + "가".repeat(41) + "\"}"))
                .andExpect(status().isBadRequest());

        // 남의 사이트는 고칠 수 없고, 공개 전에는 보이지도 않는다
        mockMvc.perform(as(bob, patch("/api/v1/members/me/sites/" + id)).content("{\"title\":\"x\"}"))
                .andExpect(status().isNotFound());
        String aliceId = JsonPath.read(mockMvc.perform(as(alice, get("/api/v1/members/me")))
                .andReturn().getResponse().getContentAsString(), "$.data.id");
        mockMvc.perform(get("/api/v1/sites").param("owner", aliceId)).andExpect(jsonPath("$.data.length()").value(0));
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites/" + id + "/publish")))
                .andExpect(jsonPath("$.data.published").value(true));
        mockMvc.perform(get("/api/v1/sites").param("owner", aliceId))
                .andExpect(jsonPath("$.data[0].title").value("내 그림방"));

        // 공개한 뒤에는 제목을 비울 수 없다
        mockMvc.perform(as(alice, patch("/api/v1/members/me/sites/" + id)).content("{\"title\":\"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.fieldErrors.title").exists());

        mockMvc.perform(as(alice, put("/api/v1/members/me/main-site")).content("{\"siteId\":\"" + id + "\"}"))
                .andExpect(jsonPath("$.data.mainSiteId").value(id));
        mockMvc.perform(as(alice, delete("/api/v1/members/me/sites/" + id)))
                .andExpect(jsonPath("$.data.sites.length()").value(0))
                .andExpect(jsonPath("$.data.mainSiteId").doesNotExist());
    }

    @Test
    void 아이디를_바꾸면_주소도_바뀌고_예시_사이트가_보인다() throws Exception {
        create(alice, "blog");
        mockMvc.perform(as(alice, patch("/api/v1/members/me/handle")).content("{\"handle\":\"alice-new\"}"))
                .andExpect(status().isOk());
        mockMvc.perform(as(alice, get("/api/v1/members/me/sites")))
                .andExpect(jsonPath("$.data.sites[0].subdomain").value("alice-new"));

        mockMvc.perform(get("/api/v1/sites").param("owner", "minji"))
                .andExpect(jsonPath("$.data[0].id").value("site-minji"))
                .andExpect(jsonPath("$.data[0].subdomain").value("minji"));
        mockMvc.perform(get("/api/v1/members/minji")).andExpect(jsonPath("$.data.plan").value("premium"));
    }
}
