package com.vibesns.member.dto;

/** 로그인 · 재발급 응답 본문. refresh token은 본문에 넣지 않고 HttpOnly 쿠키로만 준다. */
public record AuthResponse(String accessToken, MemberResponse member) {
}
