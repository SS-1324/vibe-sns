package com.vibesns.site;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.common.image.ImageStorage;
import com.vibesns.support.ApiTestSupport;
import com.vibesns.support.TestImages;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** F21 개인 웹페이지: 블록 검사, 공개본과 작성 중인 내용 나누기, 사진 (T77 · T78 · T80 · T81) */
class PageTest extends ApiTestSupport {

    @Autowired
    private ImageStorage storage;

    private String alice;
    private String bob;
    private String site;

    @BeforeEach
    void users() throws Exception {
        alice = tokenOf("alice-p");
        bob = tokenOf("bob-p");
        site = create(alice, "gallery");
    }

    private String tokenOf(String handle) throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json(handle, handle, "secret123")));
        return read(mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"" + handle + "\",\"password\":\"secret123\"}")), "$.data.accessToken");
    }

    private static <T> T read(ResultActions result, String path) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8), path);
    }

    private MockHttpServletRequestBuilder as(String token, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", "Bearer " + token).contentType(MediaType.APPLICATION_JSON);
    }

    private String create(String token, String templateId) throws Exception {
        return read(mockMvc.perform(as(token, post("/api/v1/members/me/sites"))
                .content("{\"templateId\":\"" + templateId + "\"}")).andExpect(status().isOk()), "$.data.id");
    }

    private ResultActions edit(String body) throws Exception {
        return mockMvc.perform(as(alice, patch("/api/v1/members/me/sites/" + site)).content(body));
    }

    private ResultActions blocks(String blocks) throws Exception {
        return edit("{\"blocks\":[" + blocks + "]}");
    }

    private ResultActions publish() throws Exception {
        return mockMvc.perform(as(alice, post("/api/v1/members/me/sites/" + site + "/publish")));
    }

    private ResultActions page(String address) throws Exception {
        return mockMvc.perform(get("/api/v1/pages/" + address));
    }

    private ResultActions upload(String token, String id) throws Exception {
        return mockMvc.perform(multipart("/api/v1/members/me/sites/" + id + "/images")
                .file(new MockMultipartFile("image", "a.png", "image/png", TestImages.png(40, 30)))
                .header("Authorization", "Bearer " + token));
    }

    @Test
    void 공개한_사이트만_로그인_없이_열리고_고친_내용은_다시_공개해야_보인다() throws Exception {
        page("alice-p").andExpect(status().isNotFound());
        edit("{\"title\":\"첫 제목\",\"blocks\":[{\"id\":\"a\",\"type\":\"text\",\"text\":\"<script>alert(1)</script>\"}]}")
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.changed").value(false));
        publish().andExpect(jsonPath("$.data.published").value(true)).andExpect(jsonPath("$.data.changed").value(false));
        page("ALICE-p").andExpect(status().isOk())
                .andExpect(jsonPath("$.data.site.title").value("첫 제목"))
                .andExpect(jsonPath("$.data.site.blocks[0].text").value("<script>alert(1)</script>"))
                .andExpect(jsonPath("$.data.owner.handle").value("alice-p"));

        edit("{\"title\":\"고친 제목\",\"blocks\":[]}").andExpect(jsonPath("$.data.changed").value(true));
        page("alice-p").andExpect(jsonPath("$.data.site.title").value("첫 제목"))
                .andExpect(jsonPath("$.data.site.blocks.length()").value(1));
        // 다른 사람이 보는 프로필에도 공개본이 나온다
        String owner = read(mockMvc.perform(as(alice, get("/api/v1/members/me"))), "$.data.id");
        mockMvc.perform(as(bob, get("/api/v1/sites")).param("owner", owner))
                .andExpect(jsonPath("$.data[0].title").value("첫 제목"));
        // 되돌리면 "바뀐 내용"이 없다
        publish();
        page("alice-p").andExpect(jsonPath("$.data.site.title").value("고친 제목"));

        mockMvc.perform(as(bob, delete("/api/v1/members/me/sites/" + site + "/publish"))).andExpect(status().isNotFound());
        mockMvc.perform(as(alice, delete("/api/v1/members/me/sites/" + site + "/publish")))
                .andExpect(jsonPath("$.data.published").value(false)).andExpect(jsonPath("$.data.title").value("고친 제목"));
        page("alice-p").andExpect(status().isNotFound());
    }

    @Test
    void 두_번째_사이트와_바뀐_아이디와_탈퇴() throws Exception {
        mockMvc.perform(as(alice, post("/api/v1/members/me/plan/premium")).content("{\"method\":\"card\"}"));
        String second = create(alice, "game");
        publish();
        mockMvc.perform(as(alice, post("/api/v1/members/me/sites/" + second + "/publish"))).andExpect(status().isOk());
        page("alice-p-2").andExpect(jsonPath("$.data.site.templateId").value("game"));
        page("alice-p-3").andExpect(status().isNotFound());

        mockMvc.perform(as(alice, patch("/api/v1/members/me/handle")).content("{\"handle\":\"alice-q\"}"));
        page("alice-p").andExpect(status().isNotFound());
        page("alice-q").andExpect(status().isOk());

        mockMvc.perform(as(alice, post("/api/v1/members/me/withdraw")).content("{\"password\":\"secret123\"}"))
                .andExpect(status().isOk());
        page("alice-q").andExpect(status().isNotFound());
    }

    @Test
    void 블록은_아는_모양만_저장한다() throws Exception {
        blocks("{\"id\":\"a\",\"type\":\"heading\",\"text\":\"제목\",\"onclick\":\"x\",\"html\":\"<b>\"}")
                .andExpect(jsonPath("$.data.blocks[0].text").value("제목"))
                .andExpect(jsonPath("$.data.blocks[0].html").doesNotExist())
                .andExpect(jsonPath("$.data.blocks[0].onclick").doesNotExist());
        for (String bad : new String[] {
                "{\"id\":\"a\",\"type\":\"html\",\"text\":\"x\"}",
                "{\"id\":\"A!\",\"type\":\"divider\"}",
                "{\"id\":\"a\",\"type\":\"divider\"},{\"id\":\"a\",\"type\":\"divider\"}",
                "{\"id\":\"a\",\"type\":\"text\",\"text\":5}",
                "{\"id\":\"a\",\"type\":\"text\",\"text\":\"" + "가".repeat(1001) + "\"}",
                "{\"id\":\"a\",\"type\":\"image\",\"src\":\"https://evil.example/x.png\",\"caption\":\"\"}",
                "{\"id\":\"a\",\"type\":\"image\",\"src\":\"javascript:alert(1)\",\"caption\":\"\"}",
                "{\"id\":\"a\",\"type\":\"gallery\",\"images\":[\"/mock/../x.svg\"]}",
                "5",
        }) {
            blocks(bad).andExpect(status().isBadRequest()).andExpect(jsonPath("$.error.fieldErrors.blocks").exists());
        }
        edit("{\"blocks\":{\"a\":1}}").andExpect(status().isBadRequest());
        String[] many = new String[31];
        for (int i = 0; i < many.length; i++) many[i] = "{\"id\":\"b" + i + "\",\"type\":\"divider\"}";
        blocks(String.join(",", many)).andExpect(status().isBadRequest());
        // 글자 수는 지켰지만 모두 더해 너무 긴 내용
        for (int i = 0; i < 20; i++) many[i] = "{\"id\":\"b" + i + "\",\"type\":\"text\",\"text\":\"" + "가".repeat(1000) + "\"}";
        blocks(String.join(",", Collections.nCopies(1, String.join(",", java.util.Arrays.copyOf(many, 20)))))
                .andExpect(status().isBadRequest());
        mockMvc.perform(as(alice, get("/api/v1/members/me/sites")))
                .andExpect(jsonPath("$.data.sites[0].blocks[0].text").value("제목"));
    }

    @Test
    void 링크는_https만_공개할_수_있다() throws Exception {
        for (String bad : new String[] {"javascript:alert(1)", "http://example.com", "data:text/html,x",
                "https://bank.example@evil.example", "https://localhost", "//evil.example", "그냥 글자"}) {
            blocks("{\"id\":\"a\",\"type\":\"link\",\"label\":\"눌러\",\"url\":\"" + bad + "\"}").andExpect(status().isOk());
            publish().andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.fieldErrors.blocks", containsString("https://")));
        }
        page("alice-p").andExpect(status().isNotFound());
        blocks("{\"id\":\"a\",\"type\":\"link\",\"label\":\"눌러\",\"url\":\"https://example.com/a?b=1#c\"}");
        publish().andExpect(status().isOk());
    }

    @Test
    void 내_SNS_글_블록과_지문_캐시() throws Exception {
        for (int i = 1; i <= 4; i++) {
            mockMvc.perform(multipart("/api/v1/posts").param("text", "글 " + i).header("Authorization", "Bearer " + alice));
        }
        publish(); // 갤러리 템플릿에는 "내 SNS 글"이 들어 있다
        ResultActions first = page("alice-p").andExpect(jsonPath("$.data.posts.length()").value(3))
                .andExpect(jsonPath("$.data.posts[0].text").value("글 4"));
        assertThat(first.andReturn().getResponse().getHeader(HttpHeaders.CACHE_CONTROL)).isEqualTo("no-cache");
        blocks("");
        publish();
        page("alice-p").andExpect(jsonPath("$.data.posts.length()").value(0));
    }

    @Test
    void 사진은_내_사이트에_올린_것만_쓰고_안_쓰면_파일도_지운다() throws Exception {
        String url = read(upload(alice, site).andExpect(status().isOk()), "$.data.url");
        Path file = storage.fromUrl(url);
        try {
            assertThat(file).isNotNull();
            mockMvc.perform(get(url)).andExpect(status().isOk());
            upload(bob, site).andExpect(status().isNotFound());
            String bobSite = create(bob, "blog");
            mockMvc.perform(as(bob, patch("/api/v1/members/me/sites/" + bobSite)).content("{\"coverImage\":\"" + url + "\"}"))
                    .andExpect(status().isBadRequest());

            blocks("{\"id\":\"a\",\"type\":\"gallery\",\"images\":[\"" + url + "\"]}").andExpect(status().isOk());
            publish();
            age();
            // 작성 중인 내용에서 빼도, 공개본이 쓰는 동안은 남는다
            blocks("").andExpect(status().isOk());
            upload(alice, site).andExpect(status().isOk());
            assertThat(images()).isEqualTo(2);
            // 다시 공개하면 아무도 쓰지 않는 사진이 정리된다 (방금 올린 사진은 남긴다)
            publish();
            assertThat(images()).isEqualTo(1);

            for (int i = 0; i < 19; i++) jdbcTemplate.update(
                    "INSERT INTO site_images (site_id, url) VALUES (?, ?)", Long.valueOf(site.substring(2)), "x" + i);
            upload(alice, site).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error.fieldErrors.image", containsString("20장")));
            mockMvc.perform(as(alice, delete("/api/v1/members/me/sites/" + site))).andExpect(status().isOk());
            assertThat(images()).isZero();
        } finally {
            if (file != null) Files.deleteIfExists(file);
        }
    }

    private void age() {
        jdbcTemplate.update("UPDATE site_images SET created_at = '2020-01-01 00:00:00'");
    }

    private int images() {
        return jdbcTemplate.queryForObject("SELECT COUNT(*) FROM site_images", Integer.class);
    }

    @Test
    void 받은_테마만_입힐_수_있다() throws Exception {
        edit("{\"themeId\":\"midnight\"}").andExpect(status().isForbidden());
        mockMvc.perform(as(alice, post("/api/v1/members/me/themes/midnight")).content("{}")).andExpect(status().isOk());
        edit("{\"themeId\":\"midnight\"}").andExpect(jsonPath("$.data.design.colors.background").value("#0F1226"))
                .andExpect(jsonPath("$.data.themeName").value("미드나잇"));
        publish();
        edit("{\"themeId\":\"default\"}").andExpect(jsonPath("$.data.design").isEmpty())
                .andExpect(jsonPath("$.data.changed").value(true));
        page("alice-p").andExpect(jsonPath("$.data.site.design.colors.background").value("#0F1226"));
    }

    @Test
    void 예시_사이트가_열리고_시작_블록은_화면과_같다() throws Exception {
        page("minji").andExpect(jsonPath("$.data.site.blocks[1].images.length()").value(4))
                .andExpect(jsonPath("$.data.site.title").value("민지의 토끼 그림방"));
        String server = new ClassPathResource("site-starters.json").getContentAsString(StandardCharsets.UTF_8);
        String front = Files.readString(Path.of("../src/mocks/siteStarters.json"));
        assertThat(front.replace("\r\n", "\n")).isEqualTo(server.replace("\r\n", "\n"));
    }
}
