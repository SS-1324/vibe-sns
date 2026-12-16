package com.vibesns.common.security;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * jwt.* 설정.
 * <pre>
 * jwt.secret                  서명 키(Base64, 32바이트 이상). 저장소에 넣지 않고 환경변수 JWT_SECRET으로만 받는다
 * jwt.require-secret          true면 키가 없을 때 서버를 띄우지 않는다 (배포용). false면 개발용 임시 키를 만든다
 * jwt.access-token-validity   access token 수명 (30m)
 * jwt.refresh-token-validity  refresh token 수명 (14d)
 * jwt.cookie-secure           refresh token 쿠키를 https에서만 보낼지 (로컬 http 개발은 false)
 * </pre>
 */
@ConfigurationProperties(prefix = "jwt")
public record JwtProperties(
        String secret,
        boolean requireSecret,
        Duration accessTokenValidity,
        Duration refreshTokenValidity,
        boolean cookieSecure) {

    public JwtProperties {
        if (accessTokenValidity == null) accessTokenValidity = Duration.ofMinutes(30);
        if (refreshTokenValidity == null) refreshTokenValidity = Duration.ofDays(14);
    }
}
