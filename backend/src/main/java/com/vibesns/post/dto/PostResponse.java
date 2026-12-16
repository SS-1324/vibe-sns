package com.vibesns.post.dto;

import com.vibesns.member.dto.MemberResponse;
import java.util.List;

/**
 * 화면의 글 모양 { id, authorId, text, photos, video, quoteOf, likes, reposts, createdAt }에 맞춘다.
 * author는 작성자 정보(화면이 사용자 목록에 기억해 둔다), likedByMe · repostedByMe는 보는 사람 기준.
 * 영상은 이번 범위가 아니라 항상 null.
 */
public record PostResponse(
        String id,
        String authorId,
        MemberResponse author,
        String text,
        List<String> photos,
        Object video,
        String quoteOf,
        int likes,
        int reposts,
        boolean likedByMe,
        boolean repostedByMe,
        String createdAt) {

    public static final String ID_PREFIX = "p-";
}
