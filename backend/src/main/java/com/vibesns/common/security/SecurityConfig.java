package com.vibesns.common.security;

import com.vibesns.member.mapper.MemberMapper;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * 토큰 방식 보안 설정.
 * 기본은 "로그인 필요". 로그인 없이 써야 하는 주소만 아래 공개 목록에 한 줄씩 더한다
 * (새 API를 깜빡하고 열어 두는 일을 막기 위해).
 */
@Configuration
public class SecurityConfig {

    private final AuthEntryPoint authEntryPoint;
    private final JwtProvider jwtProvider;
    private final MemberMapper memberMapper;

    public SecurityConfig(AuthEntryPoint authEntryPoint, JwtProvider jwtProvider, MemberMapper memberMapper) {
        this.authEntryPoint = authEntryPoint;
        this.jwtProvider = jwtProvider;
        this.memberMapper = memberMapper;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // 토큰을 헤더로 보내므로 세션·폼 로그인용 기능은 끈다
                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .logout(logout -> logout.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // 오류 응답 전달은 막지 않는다 (공개 주소의 400이 401로 바뀌지 않게)
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        // ── 공개 주소 ──
                        .requestMatchers(HttpMethod.GET, "/api/v1/health").permitAll()
                        // 회원가입 · 아이디 확인 · 로그인 · 재발급 · 로그아웃
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        // 저장한 이미지 조회
                        .requestMatchers(HttpMethod.GET, "/api/v1/images/**").permitAll()
                        // 글 · 피드 조회
                        .requestMatchers(HttpMethod.GET, "/api/v1/posts/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/follows").permitAll()
                        // 공개한 개인 웹페이지
                        .requestMatchers(HttpMethod.GET, "/api/v1/pages/*").permitAll()
                        // 테마 마켓 · 템플릿 · 요금제 표
                        .requestMatchers(HttpMethod.GET, "/api/v1/themes", "/api/v1/themes/*", "/api/v1/templates",
                                "/api/v1/templates/*", "/api/v1/plans", "/api/v1/sites").permitAll()
                        // 다른 사람 프로필 조회 (단, 내 정보 /members/me는 로그인 필요)
                        .requestMatchers(HttpMethod.GET, "/api/v1/members/me").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/v1/members", "/api/v1/members/*").permitAll()
                        // ── 나머지는 로그인 필요 ──
                        .anyRequest().authenticated())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(authEntryPoint)
                        .accessDeniedHandler(authEntryPoint))
                // 토큰 확인 필터를 보안 필터 줄에 끼워 넣는다
                .addFilterBefore(new JwtAuthenticationFilter(jwtProvider, memberMapper, authEntryPoint),
                        UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    /** 비밀번호는 BCrypt 해시로만 저장·비교한다 */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
