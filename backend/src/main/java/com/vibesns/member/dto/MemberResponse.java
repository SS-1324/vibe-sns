package com.vibesns.member.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.vibesns.member.mapper.MemberRow;

/**
 * 화면에 보내는 회원 정보. 화면의 사용자 모양 { id, handle, name, bio, avatar }에 맞춘다.
 * id는 바뀌지 않는 내부 번호에 "m-"를 붙인 문자열이다. 예시 회원은 화면이 쓰던 이름표(haneul 등)를 그대로 쓴다.
 */
public record MemberResponse(String id, String handle, String name, String bio, String avatar,
                             @JsonInclude(JsonInclude.Include.NON_NULL) String plan) {

    /** 글 작성자처럼 요금제가 필요 없는 곳 */
    public MemberResponse(String id, String handle, String name, String bio, String avatar) {
        this(id, handle, name, bio, avatar, null);
    }

    public static final String ID_PREFIX = "m-";

    public static MemberResponse from(MemberRow row) {
        return new MemberResponse(publicId(row.getMemberId(), row.getExampleKey()), row.getHandle(), row.getName(),
                row.getBio(), row.getAvatarUrl(), row.getPlan());
    }

    /** 화면에 보내는 회원 id: 예시 회원이면 이름표, 아니면 m-번호 */
    public static String publicId(Long memberId, String exampleKey) {
        return exampleKey != null ? exampleKey : ID_PREFIX + memberId;
    }
}
