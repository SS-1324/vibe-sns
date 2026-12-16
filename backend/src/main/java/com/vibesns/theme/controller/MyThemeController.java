package com.vibesns.theme.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.theme.dto.ApplyThemeRequest;
import com.vibesns.theme.dto.MyThemesResponse;
import com.vibesns.theme.dto.PayRequest;
import com.vibesns.theme.service.ThemeService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 내 요금제 · 받은 테마 · 적용 테마 (/api/v1/members/me/...). 모두 로그인 필요, 결제는 가짜 */
@RestController
@RequestMapping("/api/v1/members/me")
public class MyThemeController {

    private final ThemeService themeService;

    public MyThemeController(ThemeService themeService) {
        this.themeService = themeService;
    }

    @GetMapping("/themes")
    public ApiResponse<MyThemesResponse> mine(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(themeService.mine(memberId));
    }

    @PostMapping("/themes/{themeId}")
    public ApiResponse<MyThemesResponse> acquire(@AuthenticationPrincipal Long memberId, @PathVariable String themeId,
                                                 @RequestBody(required = false) PayRequest body) {
        return ApiResponse.ok(themeService.acquire(memberId, themeId, body == null ? null : body.method()));
    }

    @PutMapping("/applied-theme")
    public ApiResponse<MyThemesResponse> apply(@AuthenticationPrincipal Long memberId,
                                               @RequestBody ApplyThemeRequest body) {
        return ApiResponse.ok(themeService.apply(memberId, body.themeId()));
    }

    @PostMapping("/plan/premium")
    public ApiResponse<MyThemesResponse> upgrade(@AuthenticationPrincipal Long memberId, @RequestBody PayRequest body) {
        return ApiResponse.ok(themeService.upgrade(memberId, body.method()));
    }

    @DeleteMapping("/plan/premium")
    public ApiResponse<MyThemesResponse> downgrade(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(themeService.downgrade(memberId));
    }
}
