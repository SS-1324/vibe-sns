package com.vibesns.post.dto;

import com.vibesns.member.dto.MemberResponse;
import java.util.List;

/**
 * 피드 한 쪽.
 * items: 시간순(최신 먼저) 활동 — kind POST(글을 씀) · REPOST(리포스트함), postId, actorId(한 사람), at
 * posts: items가 가리키는 글들, members: 리포스트한 사람들, nextCursor: 다음 쪽을 부를 값(없으면 끝)
 */
public record FeedResponse(List<Item> items, List<PostResponse> posts, List<MemberResponse> members,
                           String nextCursor) {

    public record Item(String kind, String postId, String actorId, String at) {
    }
}
