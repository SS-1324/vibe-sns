package com.vibesns.post.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.post.mapper.ActivityRow;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Map;

/** 피드 커서: 마지막으로 보낸 칸(시각 · 종류 · 글 · 회원)을 글자 하나로 묶는다. 화면은 내용을 몰라도 된다. */
final class FeedCursor {

    private FeedCursor() {
    }

    static String encode(ActivityRow row) {
        String raw = row.actAt() + "|" + row.kind() + "|" + row.postId() + "|" + row.actorId();
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    static ActivityRow decode(String cursor) {
        if (cursor == null || cursor.isBlank()) return null;
        try {
            String[] parts = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8).split("\\|");
            if (parts.length != 4 || !(parts[1].equals("POST") || parts[1].equals("REPOST"))) throw new IllegalArgumentException();
            return new ActivityRow(parts[1], Long.valueOf(parts[2]), Long.valueOf(parts[3]), LocalDateTime.parse(parts[0]));
        } catch (RuntimeException e) {
            throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("cursor", "잘못된 위치 값이에요."));
        }
    }
}
