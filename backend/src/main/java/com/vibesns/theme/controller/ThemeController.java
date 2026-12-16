package com.vibesns.theme.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.theme.dto.PlansResponse;
import com.vibesns.theme.dto.TemplateResponse;
import com.vibesns.theme.dto.ThemeResponse;
import com.vibesns.theme.service.Plans;
import com.vibesns.theme.service.ThemeService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 테마 마켓 · 템플릿 · 요금제 표 (모두 공개 조회) */
@RestController
@RequestMapping("/api/v1")
public class ThemeController {

    private final ThemeService themeService;

    public ThemeController(ThemeService themeService) {
        this.themeService = themeService;
    }

    @GetMapping("/themes")
    public ApiResponse<List<ThemeResponse>> themes(@AuthenticationPrincipal Long memberId,
                                                   @RequestParam(required = false) String category,
                                                   @RequestParam(required = false) String sort,
                                                   @RequestParam(required = false) String creator) {
        if (creator != null && !creator.isBlank()) return ApiResponse.ok(themeService.byCreator(creator, memberId));
        return ApiResponse.ok(themeService.market(category, sort));
    }

    @GetMapping("/themes/{id}")
    public ApiResponse<ThemeResponse> theme(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(themeService.get(id, memberId));
    }

    @GetMapping("/templates")
    public ApiResponse<List<TemplateResponse>> templates() {
        return ApiResponse.ok(themeService.templates());
    }

    @GetMapping("/templates/{id}")
    public ApiResponse<TemplateResponse> template(@PathVariable String id) {
        return ApiResponse.ok(themeService.template(id));
    }

    @GetMapping("/plans")
    public ApiResponse<PlansResponse> plans() {
        return ApiResponse.ok(Plans.TABLE);
    }
}
