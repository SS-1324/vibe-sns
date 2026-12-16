package com.vibesns.member.service;

import com.vibesns.member.dto.AuthResponse;

/** 서비스 → 컨트롤러: 응답 본문 + 쿠키에 담을 refresh token 원문 */
public record IssuedTokens(AuthResponse body, String refreshToken) {
}
