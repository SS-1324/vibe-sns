package com.vibesns.post.mapper;

import java.time.LocalDateTime;

/** 피드 한 칸: 글을 쓴 것(POST) 또는 리포스트한 것(REPOST). actorId는 쓴 사람 · 리포스트한 사람 */
public record ActivityRow(String kind, Long postId, Long actorId, LocalDateTime actAt, String postKey, String actorKey) {

    /** 커서에서 되살릴 때 (이름표는 필요 없음) */
    public ActivityRow(String kind, Long postId, Long actorId, LocalDateTime actAt) {
        this(kind, postId, actorId, actAt, null, null);
    }
}
