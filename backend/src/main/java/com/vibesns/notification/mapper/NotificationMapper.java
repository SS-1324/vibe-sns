package com.vibesns.notification.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface NotificationMapper {

    void insert(@Param("recipientId") Long recipientId, @Param("actorId") Long actorId, @Param("type") String type,
                @Param("postId") Long postId);

    /** 좋아요 · 리포스트 · 팔로우를 취소하면 그때 만든 알림도 지운다 */
    void delete(@Param("recipientId") Long recipientId, @Param("actorId") Long actorId, @Param("type") String type,
                @Param("postId") Long postId);

    /** 꺼 둔 종류와 탈퇴한 회원이 만든 알림은 빼고, 최근 것부터 */
    List<NotificationRow> findFor(@Param("recipientId") Long recipientId, @Param("limit") int limit);

    int countUnread(@Param("recipientId") Long recipientId);

    void readAll(@Param("recipientId") Long recipientId);

    List<String> findMuted(@Param("memberId") Long memberId);

    void deleteMuted(@Param("memberId") Long memberId);

    void insertMuted(@Param("memberId") Long memberId, @Param("type") String type);

    /** 글을 지울 때: 그 글을 가리키는 알림 */
    void deleteByPost(@Param("postId") Long postId);

    /** 탈퇴할 때: 이 회원이 받거나 만든 알림을 지운다 (알림 설정은 deleteMuted) */
    void deleteAllOf(@Param("memberId") Long memberId);
}
