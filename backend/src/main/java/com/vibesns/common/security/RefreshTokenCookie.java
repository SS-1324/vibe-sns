package com.vibesns.common.security;

import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * refresh token 쿠키. JavaScript가 읽지 못하게(HttpOnly), 다른 사이트 요청에는 실리지 않게(SameSite=Strict),
 * 인증 주소(/api/v1/auth)에만 실리게 한다.
 */
@Component
public class RefreshTokenCookie {

    public static final String NAME = "vibe_rt";
    private static final String PATH = "/api/v1/auth";

    private final JwtProperties properties;

    public RefreshTokenCookie(JwtProperties properties) {
        this.properties = properties;
    }

    public String create(String token) {
        return build(token, properties.refreshTokenValidity());
    }

    public String clear() {
        return build("", Duration.ZERO);
    }

    private String build(String value, Duration maxAge) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(properties.cookieSecure())
                .sameSite("Strict")
                .path(PATH)
                .maxAge(maxAge)
                .build()
                .toString();
    }
}
