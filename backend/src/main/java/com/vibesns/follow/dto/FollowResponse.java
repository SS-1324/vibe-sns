package com.vibesns.follow.dto;

/** 팔로우 · 취소 결과: 지금 팔로우 중인지, 그 사람의 팔로워 수 */
public record FollowResponse(boolean following, int followers) {
}
