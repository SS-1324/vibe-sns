package com.vibesns.common.image;

/**
 * 이미지 종류별 한도 (PRD 7절, T39 시작 때 사용자 결정).
 * 공통: JPG · PNG, 가로 · 세로 4096px 이하. 저장할 때 새로 인코딩해 부가 정보(촬영 위치 등)를 지운다.
 * maxEdge: 저장할 때 긴 변을 이 크기로 줄인다 (0이면 줄이지 않음).
 */
public enum ImageKind {

    PROFILE("profile", 5L * 1024 * 1024, 1024),
    POST("post", 10L * 1024 * 1024, 0),
    SITE("site", 5L * 1024 * 1024, 1600);

    public static final int MAX_DIMENSION = 4096;

    private final String folder;
    private final long maxBytes;
    private final int maxEdge;

    ImageKind(String folder, long maxBytes, int maxEdge) {
        this.folder = folder;
        this.maxBytes = maxBytes;
        this.maxEdge = maxEdge;
    }

    public String folder() {
        return folder;
    }

    public long maxBytes() {
        return maxBytes;
    }

    public int maxEdge() {
        return maxEdge;
    }

    public static ImageKind fromFolder(String folder) {
        for (ImageKind kind : values()) {
            if (kind.folder.equals(folder)) return kind;
        }
        return null;
    }
}
