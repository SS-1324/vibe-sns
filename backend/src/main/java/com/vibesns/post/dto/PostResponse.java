package com.vibesns.post.dto;

import com.vibesns.member.dto.MemberResponse;
import java.util.List;

/**
 * 화면의 글 모양 { id, authorId, text, photos, video, quoteOf, likes, reposts, createdAt }에 맞춘다.
 * author는 작성자 정보(화면이 사용자 목록에 기억해 둔다), likedByMe · repostedByMe는 보는 사람 기준.
 * 영상은 예시 글에만 있다 (새 글은 항상 null). 예시 글의 id는 화면이 쓰던 이름표(post-1)를 그대로 쓴다.
 */
public record PostResponse(
        String id,
        String authorId,
        MemberResponse author,
        String text,
        List<String> photos,
        Video video,
        String quoteOf,
        int likes,
        int reposts,
        boolean likedByMe,
        boolean repostedByMe,
        String createdAt) {

    public static final String ID_PREFIX = "p-";

    public record Video(String thumbnail, String duration) {
    }

    /** 화면에 보내는 글 id: 예시 글이면 이름표, 아니면 p-번호 */
    public static String publicId(Long postId, String exampleKey) {
        return exampleKey != null ? exampleKey : ID_PREFIX + postId;
    }
}
