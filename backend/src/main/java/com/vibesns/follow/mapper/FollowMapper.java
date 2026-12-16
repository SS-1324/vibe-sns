package com.vibesns.follow.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface FollowMapper {

    /** 보이는 회원(활동 중 · 예시)끼리의 팔로우 전체, 오래된 것부터 */
    List<FollowRow> findAll(@Param("limit") int limit);

    boolean exists(@Param("followerId") Long followerId, @Param("followeeId") Long followeeId);

    void insert(@Param("followerId") Long followerId, @Param("followeeId") Long followeeId);

    void delete(@Param("followerId") Long followerId, @Param("followeeId") Long followeeId);

    int countFollowers(@Param("followeeId") Long followeeId);

    /** 탈퇴할 때: 이 회원이 하거나 받은 팔로우를 모두 지운다 */
    void deleteAllOf(@Param("memberId") Long memberId);
}
