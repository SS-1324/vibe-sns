package com.vibesns.post.mapper;

import java.time.LocalDateTime;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface PostMapper {

    void insertPost(@Param("memberId") Long memberId, @Param("text") String text, @Param("quoteOf") String quoteOf,
                    @Param("row") PostIdHolder holder);

    void insertImage(@Param("postId") Long postId, @Param("url") String url, @Param("sortOrder") int sortOrder);

    /** 활동 중인 회원의 글만. viewerId가 null이면 likedByMe · repostedByMe는 false */
    List<PostRow> findByIds(@Param("ids") List<Long> ids, @Param("viewerId") Long viewerId);

    List<PostImageRow> findImages(@Param("ids") List<Long> ids);

    /** 글쓴이 번호를 읽으며 그 글을 잠근다 (없으면 null) */
    Long lockAuthor(@Param("postId") Long postId);

    List<String> findImageUrlsOfPost(@Param("postId") Long postId);

    /** DM으로 공유한 메시지는 남기고 글 연결만 끊는다 */
    void detachFromMessages(@Param("postId") Long postId);

    void deletePost(@Param("postId") Long postId);

    /** 그 회원이 쓴 최근 글 번호 (리포스트 제외) */
    List<Long> findRecentIds(@Param("memberId") Long memberId, @Param("limit") int limit);

    int countByMember(@Param("memberId") Long memberId);

    List<String> findImageUrlsOf(@Param("memberId") Long memberId);

    void deleteImagesOf(@Param("memberId") Long memberId);

    /**
     * 피드: 글과 리포스트를 시각 · 종류 · 글 번호 · 회원 번호 순(모두 내림차순)으로 섞어 limit개.
     * cursor가 있으면 그 칸 "다음"부터 (같은 시각이 여러 개여도 빠지거나 겹치지 않게 네 값을 함께 비교한다).
     */
    List<ActivityRow> findActivities(@Param("cursor") ActivityRow cursor, @Param("actorId") Long actorId,
                                     @Param("followerId") Long followerId,
                                     @Param("limit") int limit);

    Long findIdByExampleKey(@Param("exampleKey") String exampleKey);

    List<Long> searchIds(@Param("pattern") String pattern, @Param("limit") int limit);

    boolean existsLike(@Param("postId") Long postId, @Param("memberId") Long memberId);

    void insertLike(@Param("postId") Long postId, @Param("memberId") Long memberId);

    int deleteLike(@Param("postId") Long postId, @Param("memberId") Long memberId);

    boolean existsRepost(@Param("postId") Long postId, @Param("memberId") Long memberId);

    void insertRepost(@Param("postId") Long postId, @Param("memberId") Long memberId);

    int deleteRepost(@Param("postId") Long postId, @Param("memberId") Long memberId);

    /** 생성된 글 번호를 받는 칸 */
    class PostIdHolder {
        private Long postId;
        private LocalDateTime createdAt;

        public Long getPostId() { return postId; }
        public void setPostId(Long postId) { this.postId = postId; }
        public LocalDateTime getCreatedAt() { return createdAt; }
        public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    }
}
