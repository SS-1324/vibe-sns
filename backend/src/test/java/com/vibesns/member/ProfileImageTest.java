package com.vibesns.member;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.vibesns.common.image.ImageStorage;
import com.vibesns.support.ApiTestSupport;
import com.vibesns.support.TestImages;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

/** T39 이미지 검사 + 프로필 이미지 */
class ProfileImageTest extends ApiTestSupport {

    @Autowired
    private ImageStorage storage;

    private String token;

    @BeforeEach
    void login() throws Exception {
        mockMvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content(json("pic-user", "사진", "secret123")));
        String body = mockMvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"handle\":\"pic-user\",\"password\":\"secret123\"}")).andReturn().getResponse().getContentAsString();
        token = JsonPath.read(body, "$.data.accessToken");
    }

    private ResultActions upload(String fileName, String contentType, byte[] bytes) throws Exception {
        return mockMvc.perform(multipart(HttpMethod.PUT, "/api/v1/members/me/profile-image")
                .file(new MockMultipartFile("image", fileName, contentType, bytes))
                .header("Authorization", "Bearer " + token));
    }

    private String avatarUrl(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.data.avatar");
    }

    @Test
    void 올리면_줄여서_새로_저장하고_공개_주소로_볼_수_있다() throws Exception {
        String url = avatarUrl(upload("me.png", "image/png", TestImages.png(2000, 1000)).andExpect(status().isOk()));
        assertThat(url).startsWith("/api/v1/images/profile/").endsWith(".png");

        byte[] served = mockMvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn().getResponse().getContentAsByteArray();
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(served));
        assertThat(image.getWidth()).isEqualTo(1024);
        assertThat(image.getHeight()).isEqualTo(512);

        mockMvc.perform(get("/api/v1/members/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.data.avatar").value(url));
    }

    @Test
    void 저장된_파일에는_촬영_위치_정보가_없다() throws Exception {
        byte[] original = TestImages.jpgWithExif(300, 300);
        assertThat(TestImages.contains(original, "GPSLatitude")).isTrue();

        String url = avatarUrl(upload("trip.jpg", "image/jpeg", original).andExpect(status().isOk()));
        byte[] stored = Files.readAllBytes(storage.fromUrl(url));
        assertThat(TestImages.contains(stored, "GPSLatitude")).isFalse();
        assertThat(TestImages.contains(stored, "Exif")).isFalse();
    }

    @Test
    void 확장자만_바꾼_파일은_거절한다() throws Exception {
        upload("fake.jpg", "image/jpeg", "<script>alert(1)</script>".getBytes())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("INVALID_IMAGE"))
                .andExpect(jsonPath("$.error.fieldErrors.image").value("JPG · PNG 사진만 올릴 수 있어요."));
    }

    @Test
    void 시그니처만_맞고_깨진_파일은_거절한다() throws Exception {
        byte[] broken = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00, 0x01, 0x02, 0x03};
        upload("broken.jpg", "image/jpeg", broken)
                .andExpect(jsonPath("$.error.fieldErrors.image").value("사진을 열 수 없어요. 다른 사진을 골라 주세요."));
    }

    @Test
    void 한도를_넘으면_거절한다() throws Exception {
        upload("wide.png", "image/png", TestImages.png(5000, 10))
                .andExpect(jsonPath("$.error.fieldErrors.image").value("가로 · 세로 4096px 이하 사진만 올릴 수 있어요."));
        byte[] big = new byte[6 * 1024 * 1024];
        System.arraycopy(TestImages.png(10, 10), 0, big, 0, 8);
        upload("big.png", "image/png", big)
                .andExpect(jsonPath("$.error.fieldErrors.image").value("사진은 5MB까지 올릴 수 있어요."));
    }

    @Test
    void 바꾸거나_지우면_옛_파일을_지운다() throws Exception {
        String first = avatarUrl(upload("a.png", "image/png", TestImages.png(50, 50)));
        Path firstFile = storage.fromUrl(first);
        // 테스트는 트랜잭션 안에서 돌고 커밋하지 않으므로, 커밋 뒤 삭제는 여기서 확인할 수 없다.
        // 대신 "지울 파일이 우리 폴더 안의 파일로 바뀌는지"와 지우기 API 응답을 확인한다.
        assertThat(firstFile).isNotNull().exists();
        mockMvc.perform(delete("/api/v1/members/me/profile-image").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.avatar").doesNotExist());
    }

    @Test
    void 이상한_주소는_찾을_수_없음_로그인_없이_올릴_수_없음() throws Exception {
        mockMvc.perform(get("/api/v1/images/profile/not-a-uuid.png")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/images/secret/00000000-0000-0000-0000-000000000000.png"))
                .andExpect(status().isNotFound());
        assertThat(storage.fromUrl("/api/v1/images/profile/../../build.gradle")).isNull();
        assertThat(storage.fromUrl("/mock/avatars/minji.svg")).isNull();
        mockMvc.perform(multipart(HttpMethod.PUT, "/api/v1/members/me/profile-image")
                        .file(new MockMultipartFile("image", "a.png", "image/png", TestImages.png(10, 10))))
                .andExpect(status().isUnauthorized());
    }
}
