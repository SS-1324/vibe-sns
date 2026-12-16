package com.vibesns.member.controller;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.response.ApiResponse;
import com.vibesns.common.security.RefreshTokenCookie;
import com.vibesns.member.dto.AuthResponse;
import com.vibesns.member.dto.HandleAvailability;
import com.vibesns.member.dto.LoginRequest;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.dto.SignupRequest;
import com.vibesns.member.service.AuthService;
import com.vibesns.member.service.IssuedTokens;
import com.vibesns.member.service.SignupService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** 로그인 없이 쓰는 인증 API (/api/v1/auth/**) */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final SignupService signupService;
    private final AuthService authService;
    private final RefreshTokenCookie cookie;

    public AuthController(SignupService signupService, AuthService authService, RefreshTokenCookie cookie) {
        this.signupService = signupService;
        this.authService = authService;
        this.cookie = cookie;
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<MemberResponse> signup(@RequestBody SignupRequest request) {
        return ApiResponse.ok(signupService.signup(request));
    }

    @GetMapping("/handle-available")
    public ApiResponse<HandleAvailability> handleAvailable(@RequestParam String handle) {
        return ApiResponse.ok(signupService.checkHandle(handle));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@RequestBody LoginRequest request, HttpServletResponse response) {
        return withCookie(authService.login(request), response);
    }

    /** 쿠키가 없으면 200 + data 없음(로그인 안 한 상태). 쿠키가 틀렸거나 이미 쓰였으면 401 + 쿠키 지우기 */
    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(
            @CookieValue(name = RefreshTokenCookie.NAME, required = false) String refreshToken,
            HttpServletResponse response) {
        try {
            IssuedTokens tokens = authService.refresh(refreshToken);
            return tokens == null ? ApiResponse.ok(null) : withCookie(tokens, response);
        } catch (ApiException e) {
            response.addHeader(HttpHeaders.SET_COOKIE, cookie.clear());
            throw e;
        }
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @CookieValue(name = RefreshTokenCookie.NAME, required = false) String refreshToken,
            HttpServletResponse response) {
        authService.logout(refreshToken);
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.clear());
        return ApiResponse.ok();
    }

    private ApiResponse<AuthResponse> withCookie(IssuedTokens tokens, HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.create(tokens.refreshToken()));
        return ApiResponse.ok(tokens.body());
    }
}
