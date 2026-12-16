package com.vibesns.member.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface MemberMapper {

    void insert(MemberRow member);

    MemberRow findById(@Param("memberId") Long memberId);

    MemberRow findByHandle(@Param("handle") String handle);

    boolean existsByHandle(@Param("handle") String handle);

    /** 로그인 실패 1회 더하기 (동시에 여러 번 틀려도 빠짐없이 세도록 SQL에서 더한다) */
    void increaseFailedLogin(@Param("memberId") Long memberId);

    /** 잠그고 실패 횟수를 0으로 */
    void lock(@Param("memberId") Long memberId, @Param("until") java.time.LocalDateTime until);

    /** 로그인 성공: 실패 횟수 · 잠금 지우기 */
    void resetFailedLogin(@Param("memberId") Long memberId);
}
