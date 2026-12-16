package com.vibesns.member.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.member.dto.HandleAvailability;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.member.dto.SignupRequest;
import com.vibesns.member.service.SignupService;
import org.springframework.http.HttpStatus;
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

    public AuthController(SignupService signupService) {
        this.signupService = signupService;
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
}
