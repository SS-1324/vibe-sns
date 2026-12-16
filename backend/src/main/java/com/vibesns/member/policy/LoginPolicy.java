package com.vibesns.member.policy;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** 로그인 실패 잠금 규칙 (auth.*): maxFailedLogins번 틀리면 lockDuration 동안 잠근다. */
@ConfigurationProperties(prefix = "auth")
public record LoginPolicy(int maxFailedLogins, Duration lockDuration) {

    public LoginPolicy {
        if (maxFailedLogins <= 0) maxFailedLogins = 5;
        if (lockDuration == null) lockDuration = Duration.ofMinutes(15);
    }
}
