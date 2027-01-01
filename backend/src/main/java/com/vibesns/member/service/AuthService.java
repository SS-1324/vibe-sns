package com.vibesns.member.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.security.JwtProvider;
import com.vibesns.common.security.SecureTokens;
import com.vibesns.member.dto.AuthResponse;
import com.vibesns.member.dto.LoginRequest;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import com.vibesns.member.mapper.RefreshTokenMapper;
import com.vibesns.member.policy.LoginPolicy;
import java.time.LocalDateTime;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 로그인 · 재발급 · 로그아웃.
 * - access token(JWT, 30분)은 응답 본문으로, refresh token(무작위, 14일)은 컨트롤러가 HttpOnly 쿠키로 준다.
 * - refresh token은 DB에 해시만 저장하고, 재발급할 때마다 지우고 새로 만든다 (한 번 쓴 토큰은 다시 못 씀).
 */
@Service
public class AuthService {

    private final MemberMapper memberMapper;
    private final RefreshTokenMapper refreshTokenMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final LoginPolicy loginPolicy;

    // 없는 아이디로 로그인해도 비밀번호 비교 시간을 똑같이 쓰기 위한 가짜 해시 (응답 시간으로 아이디 유무를 알 수 없게)
    private final String dummyHash;

    public AuthService(MemberMapper memberMapper, RefreshTokenMapper refreshTokenMapper,
                       PasswordEncoder passwordEncoder, JwtProvider jwtProvider, LoginPolicy loginPolicy) {
        this.memberMapper = memberMapper;
        this.refreshTokenMapper = refreshTokenMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtProvider = jwtProvider;
        this.loginPolicy = loginPolicy;
        this.dummyHash = passwordEncoder.encode(SecureTokens.newToken());
    }

    // 실패 횟수 · 잠금은 로그인 실패(예외)여도 저장돼야 하므로 ApiException으로는 되돌리지 않는다
    @Transactional(noRollbackFor = ApiException.class)
    public IssuedTokens login(LoginRequest request) {
        String handle = request.handle() == null ? "" : request.handle().strip();
        String password = request.password() == null ? "" : request.password();
        MemberRow member = handle.isEmpty() ? null : memberMapper.findByHandle(handle);

        if (member == null || !member.isActive()) {
            passwordEncoder.matches(password, dummyHash);
            throw new ApiException(ErrorCode.LOGIN_FAILED);
        }

        LocalDateTime now = LocalDateTime.now();
        if (member.getLockedUntil() != null && member.getLockedUntil().isAfter(now)) {
            throw new ApiException(ErrorCode.ACCOUNT_LOCKED);
        }

        if (!passwordEncoder.matches(password, member.getPasswordHash())) {
            recordFailure(member.getMemberId(), now);
        }

        memberMapper.resetFailedLogin(member.getMemberId());
        return issue(member);
    }

    /**
     * 틀린 비밀번호 1회 기록. 정해진 횟수에 닿으면 잠근다.
     * 비밀번호 변경 화면에서 "지금 비밀번호"를 틀린 것도 같은 횟수로 센다 (T38).
     */
    public void recordFailure(Long memberId, LocalDateTime now) {
        memberMapper.increaseFailedLogin(memberId);
        MemberRow after = memberMapper.findById(memberId);
        if (after.getFailedLoginCount() >= loginPolicy.maxFailedLogins()) {
            memberMapper.lock(memberId, now.plus(loginPolicy.lockDuration()));
            throw new ApiException(ErrorCode.ACCOUNT_LOCKED);
        }
        throw new ApiException(ErrorCode.LOGIN_FAILED);
    }

    /** refresh token으로 새 토큰 한 쌍. 쿠키가 없으면 null (로그인 안 한 상태 — 오류가 아님) */
    @Transactional
    public IssuedTokens refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) return null;
        String hash = SecureTokens.sha256(refreshToken);
        Long memberId = refreshTokenMapper.findMemberId(hash, LocalDateTime.now());
        // 지운 줄이 0이면 이미 쓰인 토큰: 같은 토큰으로 두 번 재발급할 수 없다
        if (memberId == null || refreshTokenMapper.deleteByHash(hash) == 0) {
            throw new ApiException(ErrorCode.REFRESH_INVALID);
        }
        MemberRow member = memberMapper.findById(memberId);
        if (member == null || !member.isActive()) throw new ApiException(ErrorCode.REFRESH_INVALID);
        return issue(member);
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshTokenMapper.deleteByHash(SecureTokens.sha256(refreshToken));
        }
    }

    /** 이 회원의 모든 기기 로그인 끝내기 (비밀번호 변경 · 탈퇴) */
    public void logoutEverywhere(Long memberId) {
        refreshTokenMapper.deleteByMember(memberId);
    }

    /** 새 토큰 한 쌍을 만들고 refresh token 해시를 저장한다. 만료된 토큰도 이때 정리한다. */
    public IssuedTokens issue(MemberRow member) {
        LocalDateTime now = LocalDateTime.now();
        // 조건으로 한꺼번에 지우면 다른 사람의 토큰 행까지 기다리다 교착이 난다 → 찾아서 하나씩 지운다 (T59)
        refreshTokenMapper.findExpired(now).forEach(refreshTokenMapper::deleteByHash);
        String refreshToken = SecureTokens.newToken();
        refreshTokenMapper.insert(member.getMemberId(), SecureTokens.sha256(refreshToken),
                now.plus(jwtProvider.getRefreshTokenValidity()));
        String accessToken = jwtProvider.createAccessToken(member.getMemberId());
        return new IssuedTokens(new AuthResponse(accessToken, MemberResponse.from(member)), refreshToken);
    }
}
