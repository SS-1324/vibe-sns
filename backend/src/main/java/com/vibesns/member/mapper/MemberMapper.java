package com.vibesns.member.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface MemberMapper {

    void insert(MemberRow member);

    MemberRow findById(@Param("memberId") Long memberId);

    MemberRow findByHandle(@Param("handle") String handle);

    /** 예시 회원 이름표(haneul 등)로 찾기 */
    Long findIdByExampleKey(@Param("exampleKey") String exampleKey);

    /** 아직 비밀번호가 없어 로그인할 수 없는 예시 회원 */
    java.util.List<Long> findLockedExampleIds();

    /** 예시 회원에게 비밀번호를 주고 로그인할 수 있게 한다. 바꾼 줄 수 (이미 켜졌거나 탈퇴했으면 0) */
    int activateExample(@Param("memberId") Long memberId, @Param("passwordHash") String passwordHash);

    /** 보이는 회원(활동 + 예시) 목록, 가입 순 */
    java.util.List<MemberRow> findVisible(@Param("limit") int limit);

    /** 보이는 회원 중 이름 · 아이디 · 소개에 pattern이 들어간 사람 (pattern은 소문자, %·_·!는 !로 감싼 것) */
    java.util.List<MemberRow> search(@Param("pattern") String pattern, @Param("limit") int limit);

    boolean existsByHandle(@Param("handle") String handle);

    /** 로그인 실패 1회 더하기 (동시에 여러 번 틀려도 빠짐없이 세도록 SQL에서 더한다) */
    void increaseFailedLogin(@Param("memberId") Long memberId);

    /** 잠그고 실패 횟수를 0으로 */
    void lock(@Param("memberId") Long memberId, @Param("until") java.time.LocalDateTime until);

    /** 로그인 성공: 실패 횟수 · 잠금 지우기 */
    void resetFailedLogin(@Param("memberId") Long memberId);

    void updateProfile(@Param("memberId") Long memberId, @Param("name") String name, @Param("bio") String bio);

    void updateHandle(@Param("memberId") Long memberId, @Param("handle") String handle);

    void updatePassword(@Param("memberId") Long memberId, @Param("passwordHash") String passwordHash);

    void updateAvatar(@Param("memberId") Long memberId, @Param("avatarUrl") String avatarUrl);

    /** 탈퇴: 상태만 바꾸고 아이디는 비워(다른 사람이 쓸 수 있게) 개인 정보를 지운다 */
    void withdraw(@Param("memberId") Long memberId);
}
