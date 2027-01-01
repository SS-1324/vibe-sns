package com.vibesns.common.security;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.member.mapper.MemberMapper;
import com.vibesns.member.mapper.MemberRow;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * 요청마다 "Authorization: Bearer 토큰"을 확인해 누구의 요청인지(회원 번호) 기록한다.
 * 토큰이 없으면 그대로 통과시키고, 막을지는 SecurityConfig의 주소 규칙이 정한다.
 * 토큰이 있는데 만료됐거나 틀리면 공개 주소여도 401로 답한다. "로그인 안 한 사람"으로 처리하면 내 좋아요 표시가 꺼져 보이므로,
 * 화면이 재발급한 뒤 다시 요청하게 한다. 재발급 · 로그인 · 로그아웃(/auth/)은 만료된 토큰이 붙어 와도 통과한다.
 * 컨트롤러에서는 @AuthenticationPrincipal Long memberId로 꺼낸다.
 * @Component를 붙이지 않는다 (붙이면 일반 필터로도 한 번 더 등록된다). SecurityConfig에서 만든다.
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER = "Bearer ";
    private static final String AUTH_PATH = "/api/v1/auth/";

    private final JwtProvider jwtProvider;
    private final MemberMapper memberMapper;
    private final AuthEntryPoint authEntryPoint;

    public JwtAuthenticationFilter(JwtProvider jwtProvider, MemberMapper memberMapper, AuthEntryPoint authEntryPoint) {
        this.authEntryPoint = authEntryPoint;
        this.jwtProvider = jwtProvider;
        this.memberMapper = memberMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith(BEARER)) {
            try {
                Long memberId = jwtProvider.parseMemberId(header.substring(BEARER.length()));
                MemberRow member = memberMapper.findById(memberId);
                // 탈퇴한 회원의 남은 토큰은 쓰지 못하게 한다
                if (member == null || !member.isActive()) throw new ApiException(ErrorCode.AUTH_REQUIRED);
                SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                        memberId, null, List.of(new SimpleGrantedAuthority("ROLE_USER"))));
            } catch (ApiException e) {
                // 필터의 예외는 전역 예외 처리기로 가지 않는다. 이유만 남기고 응답은 AuthEntryPoint가 만든다
                request.setAttribute(AuthEntryPoint.AUTH_ERROR, e);
                boolean badToken = e.getErrorCode() == ErrorCode.TOKEN_EXPIRED || e.getErrorCode() == ErrorCode.TOKEN_INVALID;
                if (badToken && !request.getRequestURI().startsWith(AUTH_PATH)) {
                    authEntryPoint.commence(request, response, null);
                    return;
                }
            }
        }
        chain.doFilter(request, response);
    }
}
