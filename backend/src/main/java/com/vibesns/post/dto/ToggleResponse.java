package com.vibesns.post.dto;

/** 좋아요 · 리포스트를 누른 뒤의 상태: 지금 숫자와 내가 눌렀는지 */
public record ToggleResponse(int count, boolean active) {
}
