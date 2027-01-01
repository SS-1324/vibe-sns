package com.vibesns.member.mapper;

import java.time.LocalDateTime;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/** refresh_tokens: 토큰 원문이 아니라 SHA-256 해시로만 저장 · 조회한다. */
@Mapper
public interface RefreshTokenMapper {

    void insert(@Param("memberId") Long memberId, @Param("tokenHash") String tokenHash,
                @Param("expiresAt") LocalDateTime expiresAt);

    /** 아직 만료되지 않은 토큰의 회원 번호. 없으면 null */
    Long findMemberId(@Param("tokenHash") String tokenHash, @Param("now") LocalDateTime now);

    /** 지운 줄 수. 0이면 이미 쓰였거나 없는 토큰이다 (동시에 두 번 써도 한쪽만 1을 받는다). */
    int deleteByHash(@Param("tokenHash") String tokenHash);

    int deleteByMember(@Param("memberId") Long memberId);

    /** 만료된 토큰 (한 번에 100개까지). 잠그지 않고 읽는다 */
    List<String> findExpired(@Param("now") LocalDateTime now);
}
