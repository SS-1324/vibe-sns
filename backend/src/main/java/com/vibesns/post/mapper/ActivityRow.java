package com.vibesns.post.mapper;

import java.time.LocalDateTime;

/** 피드 한 칸: 글을 쓴 것(POST) 또는 리포스트한 것(REPOST). actorId는 쓴 사람 · 리포스트한 사람 */
public record ActivityRow(String kind, Long postId, Long actorId, LocalDateTime actAt) {
}
