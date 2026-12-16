package com.vibesns.follow.mapper;

/** follows 한 줄 + 양쪽 회원의 예시 이름표 (화면 id를 만들 때 쓴다) */
public record FollowRow(Long followerId, String followerKey, Long followeeId, String followeeKey) {
}
