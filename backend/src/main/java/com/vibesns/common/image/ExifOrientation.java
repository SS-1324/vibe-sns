package com.vibesns.common.image;

import java.awt.Graphics2D;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/**
 * JPG의 회전 표시(EXIF Orientation). 휴대폰은 세워 찍은 사진도 눕힌 채 저장하고 "이렇게 돌려서 보세요"라고 적어 둔다.
 * 저장할 때 EXIF를 지우므로, 그 전에 표시를 읽어 픽셀을 직접 돌린다.
 */
final class ExifOrientation {

    private static final int NORMAL = 1;
    private static final int TAG = 0x0112;

    private ExifOrientation() {
    }

    /** 1~8. 표시가 없거나 읽을 수 없으면 1(그대로) */
    static int read(byte[] jpg) {
        try {
            ByteBuffer file = ByteBuffer.wrap(jpg);
            int at = 2; // 파일 시작 표시(FF D8) 다음
            while ((file.get(at) & 0xFF) == 0xFF) {
                int marker = file.get(at + 1) & 0xFF;
                if (marker == 0xDA || marker == 0xD9) return NORMAL; // 여기부터 그림 내용
                int length = file.getShort(at + 2) & 0xFFFF;
                if (marker == 0xE1 && file.getInt(at + 4) == 0x45786966) { // "Exif"
                    return readTiff(file.slice(at + 10, length - 8));
                }
                at += 2 + length;
            }
            return NORMAL;
        } catch (RuntimeException e) {
            return NORMAL; // 깨진 정보 때문에 사진을 거절하지는 않는다
        }
    }

    private static int readTiff(ByteBuffer tiff) {
        tiff.order(tiff.get(0) == 'I' ? ByteOrder.LITTLE_ENDIAN : ByteOrder.BIG_ENDIAN);
        int list = tiff.getInt(4);
        int count = tiff.getShort(list) & 0xFFFF;
        for (int i = 0; i < count; i++) {
            int entry = list + 2 + i * 12;
            if ((tiff.getShort(entry) & 0xFFFF) == TAG) {
                int value = tiff.getShort(entry + 8);
                return value >= 1 && value <= 8 ? value : NORMAL;
            }
        }
        return NORMAL;
    }

    static BufferedImage apply(BufferedImage image, int orientation) {
        int w = image.getWidth();
        int h = image.getHeight();
        AffineTransform turn = switch (orientation) {
            case 2 -> new AffineTransform(-1, 0, 0, 1, w, 0);   // 좌우 뒤집기
            case 3 -> new AffineTransform(-1, 0, 0, -1, w, h);  // 180도
            case 4 -> new AffineTransform(1, 0, 0, -1, 0, h);   // 상하 뒤집기
            case 5 -> new AffineTransform(0, 1, 1, 0, 0, 0);    // 왼쪽 위 대각선으로 뒤집기
            case 6 -> new AffineTransform(0, 1, -1, 0, h, 0);   // 시계 방향 90도
            case 7 -> new AffineTransform(0, -1, -1, 0, h, w);  // 오른쪽 위 대각선으로 뒤집기
            case 8 -> new AffineTransform(0, -1, 1, 0, 0, w);   // 시계 반대 방향 90도
            default -> null;
        };
        if (turn == null) return image;
        boolean swap = orientation >= 5;
        BufferedImage target = new BufferedImage(swap ? h : w, swap ? w : h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = target.createGraphics();
        try {
            g.drawImage(image, turn, null);
        } finally {
            g.dispose();
        }
        return target;
    }
}
