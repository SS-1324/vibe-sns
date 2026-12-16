package com.vibesns.common.security;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * access token(JWT) 만들기 · 확인하기.
 * 토큰 안에는 회원 번호(sub)와 발급 · 만료 시각만 넣는다. JWT 내용은 누구나 읽을 수 있으므로 개인정보를 넣지 않는다.
 */
@Component
public class JwtProvider {

    private static final Logger log = LoggerFactory.getLogger(JwtProvider.class);
    private static final int MIN_KEY_BYTES = 32;

    private final SecretKey key;
    private final Duration accessTokenValidity;
    private final Duration refreshTokenValidity;

    public JwtProvider(JwtProperties properties) {
        this.key = createKey(properties.secret(), properties.requireSecret());
        this.accessTokenValidity = properties.accessTokenValidity();
        this.refreshTokenValidity = properties.refreshTokenValidity();
    }

    public String createAccessToken(Long memberId) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(memberId))
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(accessTokenValidity)))
                .signWith(key)
                .compact();
    }

    /** 토큰을 확인하고 회원 번호를 꺼낸다. 만료 → TOKEN_EXPIRED(화면이 재발급), 위조 · 형식 오류 → TOKEN_INVALID */
    public Long parseMemberId(String token) {
        try {
            String subject = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload().getSubject();
            return Long.valueOf(subject);
        } catch (ExpiredJwtException e) {
            throw new ApiException(ErrorCode.TOKEN_EXPIRED);
        } catch (JwtException | IllegalArgumentException e) {
            throw new ApiException(ErrorCode.TOKEN_INVALID);
        }
    }

    public Duration getAccessTokenValidity() {
        return accessTokenValidity;
    }

    public Duration getRefreshTokenValidity() {
        return refreshTokenValidity;
    }

    private static SecretKey createKey(String secret, boolean requireSecret) {
        if (secret == null || secret.isBlank()) {
            if (requireSecret) {
                throw new IllegalStateException("jwt.secret이 없어요. 환경변수 JWT_SECRET에 Base64 키(32바이트 이상)를 넣어 주세요.");
            }
            // 개발용: 서버를 켤 때마다 새 임시 키를 만든다. 키를 어디에도 저장하지 않으므로, 서버를 다시 켜면 다시 로그인해야 한다.
            log.warn("JWT_SECRET이 없어 개발용 임시 키를 만들었어요. 배포할 때는 JWT_SECRET과 JWT_REQUIRE_SECRET=true를 설정하세요.");
            byte[] random = new byte[MIN_KEY_BYTES];
            new SecureRandom().nextBytes(random);
            return Keys.hmacShaKeyFor(random);
        }
        byte[] bytes;
        try {
            bytes = Decoders.BASE64.decode(secret.trim());
        } catch (RuntimeException e) {
            throw new IllegalStateException("jwt.secret은 Base64 문자열이어야 해요.");
        }
        if (bytes.length < MIN_KEY_BYTES) {
            throw new IllegalStateException("jwt.secret은 디코딩 후 32바이트 이상이어야 해요.");
        }
        return Keys.hmacShaKeyFor(bytes);
    }
}
