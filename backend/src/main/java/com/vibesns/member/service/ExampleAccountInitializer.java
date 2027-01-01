package com.vibesns.member.service;

import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.policy.AccountRules;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * 서버가 켜질 때 예시 회원(haneul 등)에게 비밀번호를 만들어 로그인할 수 있게 한다 (T62).
 * 비밀번호는 SEED_PASSWORD로만 받고, DB에는 BCrypt 결과만 저장한다. 저장소가 공개라서 SQL 파일에는 해시도 넣지 않는다.
 * 설정이 없으면 예시 회원은 로그인할 수 없다. 이미 비밀번호가 있는 회원(ACTIVE)이나 탈퇴한 회원은 건드리지 않는다.
 */
@Component
public class ExampleAccountInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ExampleAccountInitializer.class);

    private final MemberMapper memberMapper;
    private final PasswordEncoder passwordEncoder;
    private final String seedPassword;

    public ExampleAccountInitializer(MemberMapper memberMapper, PasswordEncoder passwordEncoder,
                                     @Value("${seed.password:}") String seedPassword) {
        this.memberMapper = memberMapper;
        this.passwordEncoder = passwordEncoder;
        this.seedPassword = seedPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (seedPassword.isBlank()) return;
        String problem = AccountRules.checkPassword(seedPassword);
        if (problem != null) {
            log.warn("SEED_PASSWORD를 쓸 수 없어 예시 회원 로그인을 켜지 않았습니다: {}", problem);
            return;
        }
        int count = 0;
        for (Long memberId : memberMapper.findLockedExampleIds()) {
            // 회원마다 따로 encode → 같은 비밀번호여도 저장되는 값(솔트)이 서로 다르다
            count += memberMapper.activateExample(memberId, passwordEncoder.encode(seedPassword));
        }
        if (count > 0) log.info("예시 회원 {}명의 로그인을 켰습니다", count);
    }
}
