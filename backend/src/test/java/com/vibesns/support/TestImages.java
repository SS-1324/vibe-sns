package com.vibesns.support;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import javax.imageio.ImageIO;

/** 테스트용 이미지 만들기 */
public final class TestImages {

    private TestImages() {
    }

    public static byte[] png(int width, int height) throws IOException {
        return write(draw(width, height, BufferedImage.TYPE_INT_ARGB), "png");
    }

    public static byte[] jpg(int width, int height) throws IOException {
        return write(draw(width, height, BufferedImage.TYPE_INT_RGB), "jpeg");
    }

    /** 촬영 위치 같은 부가 정보(EXIF APP1 구간)를 넣은 JPG. 내용 안에 "GPSLatitude" 글자가 들어 있다 */
    public static byte[] jpgWithExif(int width, int height) throws IOException {
        byte[] plain = jpg(width, height);
        byte[] payload = "Exif\0\0GPSLatitude=37.5665;GPSLongitude=126.9780".getBytes(StandardCharsets.ISO_8859_1);
        int length = payload.length + 2;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(plain, 0, 2); // SOI (FF D8)
        out.write(new byte[] {(byte) 0xFF, (byte) 0xE1, (byte) (length >> 8), (byte) length});
        out.write(payload);
        out.write(plain, 2, plain.length - 2);
        return out.toByteArray();
    }

    private static BufferedImage draw(int width, int height, int type) {
        BufferedImage image = new BufferedImage(width, height, type);
        Graphics2D g = image.createGraphics();
        g.setColor(new Color(120, 80, 220));
        g.fillRect(0, 0, width, height);
        g.dispose();
        return image;
    }

    private static byte[] write(BufferedImage image, String format) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, format, out);
        return out.toByteArray();
    }

    public static boolean contains(byte[] haystack, String text) {
        return new String(haystack, StandardCharsets.ISO_8859_1).contains(text);
    }
}
