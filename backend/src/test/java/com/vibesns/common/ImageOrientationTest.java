package com.vibesns.common;

import static org.assertj.core.api.Assertions.assertThat;

import com.vibesns.common.image.ImageCleaner;
import com.vibesns.common.image.ImageKind;
import com.vibesns.support.TestImages;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.nio.ByteOrder;
import java.util.Arrays;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockMultipartFile;

/** T51 휴대폰 사진의 회전 표시(EXIF Orientation 1~8)대로 바로 세워 저장한다 */
class ImageOrientationTest {

    private static BufferedImage clean(byte[] jpg) throws Exception {
        byte[] out = ImageCleaner.clean(new MockMultipartFile("image", "a.jpg", "image/jpeg", jpg), ImageKind.POST).bytes();
        assertThat(TestImages.contains(out, "Exif")).isFalse();
        return ImageIO.read(new ByteArrayInputStream(out));
    }

    // 네 모서리 색: 왼쪽 위 · 오른쪽 위 · 왼쪽 아래 · 오른쪽 아래 (R 빨강, G 초록, B 파랑, W 흰색)
    private static String corners(BufferedImage image) {
        int right = image.getWidth() - 9;
        int bottom = image.getHeight() - 9;
        return "" + color(image.getRGB(8, 8)) + color(image.getRGB(right, 8))
                + color(image.getRGB(8, bottom)) + color(image.getRGB(right, bottom));
    }

    private static char color(int rgb) {
        boolean r = (rgb >> 16 & 255) > 128;
        boolean g = (rgb >> 8 & 255) > 128;
        boolean b = (rgb & 255) > 128;
        return r && g && b ? 'W' : r ? 'R' : g ? 'G' : b ? 'B' : '?';
    }

    @ParameterizedTest
    @CsvSource({"1,RGBW", "2,GRWB", "3,WBGR", "4,BWRG", "5,RBGW", "6,BRWG", "7,WGBR", "8,GWRB"})
    void 회전_표시대로_바로_세운다(int orientation, String expected) throws Exception {
        for (ByteOrder order : new ByteOrder[] {ByteOrder.LITTLE_ENDIAN, ByteOrder.BIG_ENDIAN}) {
            BufferedImage image = clean(TestImages.jpgWithOrientation(128, 64, orientation, order));
            assertThat(image.getWidth()).isEqualTo(orientation >= 5 ? 64 : 128);
            assertThat(image.getHeight()).isEqualTo(orientation >= 5 ? 128 : 64);
            assertThat(corners(image)).isEqualTo(expected);
        }
    }

    @Test
    void 회전_정보가_깨졌으면_그대로_저장한다() throws Exception {
        byte[] weird = TestImages.jpgWithOrientation(128, 64, 99, ByteOrder.LITTLE_ENDIAN);
        assertThat(corners(clean(weird))).isEqualTo("RGBW");
        // 항목 목록의 위치가 파일 밖을 가리키는 경우
        byte[] broken = TestImages.jpgWithOrientation(128, 64, 6, ByteOrder.LITTLE_ENDIAN);
        Arrays.fill(broken, 16, 20, (byte) 0x7F);
        assertThat(corners(clean(broken))).isEqualTo("RGBW");
    }
}
