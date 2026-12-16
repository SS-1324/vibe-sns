package com.vibesns.member.dto;

import com.vibesns.member.mapper.MemberRow;

/**
 * 화면에 보내는 회원 정보. 화면의 사용자 모양 { id, handle, name, bio, avatar }에 맞춘다.
 * id는 바뀌지 않는 내부 번호에 "m-"를 붙인 문자열이다 (화면의 예시 사용자 id와 겹치지 않게).
 */
public record MemberResponse(String id, String handle, String name, String bio, String avatar) {

    public static final String ID_PREFIX = "m-";

    public static MemberResponse from(MemberRow row) {
        return new MemberResponse(ID_PREFIX + row.getMemberId(), row.getHandle(), row.getName(), row.getBio(),
                row.getAvatarUrl());
    }
}
