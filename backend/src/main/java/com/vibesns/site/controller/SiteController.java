package com.vibesns.site.controller;

import com.vibesns.common.id.PublicIds;
import com.vibesns.common.response.ApiResponse;
import com.vibesns.site.dto.CreateSiteRequest;
import com.vibesns.site.dto.MainSiteRequest;
import com.vibesns.site.dto.MySitesResponse;
import com.vibesns.site.dto.SiteResponse;
import com.vibesns.site.dto.UpdateSiteRequest;
import com.vibesns.site.service.SiteService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 웹사이트. 다른 사람의 사이트 조회는 공개, 나머지는 로그인 필요 */
@RestController
@RequestMapping("/api/v1")
public class SiteController {

    private final SiteService siteService;
    private final PublicIds publicIds;

    public SiteController(SiteService siteService, PublicIds publicIds) {
        this.siteService = siteService;
        this.publicIds = publicIds;
    }

    @GetMapping("/sites")
    public ApiResponse<List<SiteResponse>> byOwner(@AuthenticationPrincipal Long memberId, @RequestParam String owner) {
        return ApiResponse.ok(siteService.byOwner(publicIds.memberId(owner), memberId));
    }

    @GetMapping("/members/me/sites")
    public ApiResponse<MySitesResponse> mine(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(siteService.mine(memberId));
    }

    @PostMapping("/members/me/sites")
    public ApiResponse<SiteResponse> create(@AuthenticationPrincipal Long memberId, @RequestBody CreateSiteRequest body) {
        return ApiResponse.ok(siteService.create(memberId, body.templateId()));
    }

    @PatchMapping("/members/me/sites/{id}")
    public ApiResponse<SiteResponse> update(@AuthenticationPrincipal Long memberId, @PathVariable String id,
                                            @RequestBody UpdateSiteRequest body) {
        return ApiResponse.ok(siteService.update(memberId, id, body));
    }

    @PostMapping("/members/me/sites/{id}/publish")
    public ApiResponse<SiteResponse> publish(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(siteService.publish(memberId, id));
    }

    @DeleteMapping("/members/me/sites/{id}")
    public ApiResponse<MySitesResponse> delete(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(siteService.delete(memberId, id));
    }

    @PutMapping("/members/me/main-site")
    public ApiResponse<MySitesResponse> setMain(@AuthenticationPrincipal Long memberId, @RequestBody MainSiteRequest body) {
        return ApiResponse.ok(siteService.setMain(memberId, body.siteId()));
    }
}
