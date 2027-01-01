package com.vibesns.common.image;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;
import java.util.Iterator;
import java.util.Map;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.web.multipart.MultipartFile;

/**
 * 올린 이미지 검사 + 깨끗하게 다시 만들기.
 * <ol>
 *   <li>용량: 종류별 한도 이하</li>
 *   <li>형식: 파일 이름 · 확장자 · Content-Type이 아니라 <b>파일 앞부분(시그니처)</b>으로 JPG · PNG 판별</li>
 *   <li>크기: 전체를 펼치기 전에 가로 · 세로만 먼저 읽어 4096px 이하인지 (작은 파일이 거대한 그림으로 펼쳐지는 압축 폭탄 방지)</li>
 *   <li>열기: 실제로 그림으로 열리는지</li>
 *   <li>바로 세우기: 휴대폰 사진의 회전 표시(EXIF)대로 픽셀을 돌린다</li>
 *   <li>다시 만들기: 픽셀만 새 파일로 인코딩한다 → EXIF(촬영 위치 · 기기 정보) 같은 부가 정보가 남지 않는다</li>
 * </ol>
 * 통과하지 못하면 INVALID_IMAGE(fieldErrors.image)를 던진다.
 */
public final class ImageCleaner {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

    private ImageCleaner() {
    }

    /** 새로 만든 파일 내용과 확장자(jpg · png) */
    public record CleanImage(byte[] bytes, String extension) {
    }

    public static CleanImage clean(MultipartFile file, ImageKind kind) {
        if (file == null || file.isEmpty()) throw invalid("사진을 골라 주세요.");
        if (file.getSize() > kind.maxBytes()) {
            throw invalid("사진은 " + (kind.maxBytes() / 1024 / 1024) + "MB까지 올릴 수 있어요.");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw invalid("사진을 읽지 못했어요. 다시 시도해 주세요.");
        }
        String extension = startsWith(bytes, JPEG) ? "jpg" : startsWith(bytes, PNG) ? "png" : null;
        if (extension == null) throw invalid("JPG · PNG 사진만 올릴 수 있어요.");

        BufferedImage image = decode(bytes);
        image = shrink(image, kind.maxEdge());
        if (extension.equals("jpg")) image = ExifOrientation.apply(image, ExifOrientation.read(bytes));
        return new CleanImage(encode(image, extension), extension);
    }

    private static BufferedImage decode(byte[] bytes) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalid(null);
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true); // 부가 정보(metadata)는 읽지 않는다
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || width > ImageKind.MAX_DIMENSION || height > ImageKind.MAX_DIMENSION) {
                    throw invalid("가로 · 세로 " + ImageKind.MAX_DIMENSION + "px 이하 사진만 올릴 수 있어요.");
                }
                return reader.read(0);
            } finally {
                reader.dispose();
            }
        } catch (ApiException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw invalid(null);
        }
    }

    // 긴 변이 maxEdge보다 크면 비율을 지키며 줄인다
    private static BufferedImage shrink(BufferedImage image, int maxEdge) {
        int longest = Math.max(image.getWidth(), image.getHeight());
        if (maxEdge <= 0 || longest <= maxEdge) return image;
        double scale = (double) maxEdge / longest;
        int width = Math.max(1, (int) Math.round(image.getWidth() * scale));
        int height = Math.max(1, (int) Math.round(image.getHeight() * scale));
        return redraw(image, width, height, image.getColorModel().hasAlpha());
    }

    private static byte[] encode(BufferedImage image, String extension) {
        // JPG는 투명도가 없으므로 RGB로 다시 그린다 (PNG는 투명도를 지킨다)
        BufferedImage target = extension.equals("jpg")
                ? redraw(image, image.getWidth(), image.getHeight(), false)
                : redraw(image, image.getWidth(), image.getHeight(), true);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (!ImageIO.write(target, extension.equals("jpg") ? "jpeg" : "png", out)) throw invalid(null);
            return out.toByteArray();
        } catch (IOException e) {
            throw invalid(null);
        }
    }

    private static BufferedImage redraw(BufferedImage source, int width, int height, boolean alpha) {
        BufferedImage target = new BufferedImage(width, height,
                alpha ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D g = target.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            if (!alpha) {
                g.setColor(java.awt.Color.WHITE);
                g.fillRect(0, 0, width, height);
            }
            g.drawImage(source, 0, 0, width, height, null);
        } finally {
            g.dispose();
        }
        return target;
    }

    private static boolean startsWith(byte[] bytes, byte[] signature) {
        return bytes.length >= signature.length && Arrays.equals(Arrays.copyOf(bytes, signature.length), signature);
    }

    private static ApiException invalid(String message) {
        String text = message != null ? message : "사진을 열 수 없어요. 다른 사진을 골라 주세요.";
        return new ApiException(ErrorCode.INVALID_IMAGE, text, Map.of("image", text));
    }
}
