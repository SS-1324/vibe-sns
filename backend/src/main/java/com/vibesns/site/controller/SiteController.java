package com.vibesns.site.controller;

import com.vibesns.common.id.PublicIds;
import com.vibesns.common.response.ApiResponse;
import com.vibesns.site.dto.CreateSiteRequest;
import com.vibesns.site.dto.MainSiteRequest;
import com.vibesns.site.dto.MySitesResponse;
import com.vibesns.site.dto.PageResponse;
import com.vibesns.site.dto.SiteResponse;
import com.vibesns.site.dto.UpdateSiteRequest;
import com.vibesns.site.service.SiteService;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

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

    /** 공개 취소: 작성 중인 내용은 그대로 두고 방문자에게만 닫는다 */
    @DeleteMapping("/members/me/sites/{id}/publish")
    public ApiResponse<SiteResponse> unpublish(@AuthenticationPrincipal Long memberId, @PathVariable String id) {
        return ApiResponse.ok(siteService.unpublish(memberId, id));
    }

    /** multipart 항목 이름: image (JPG · PNG, 5MB, 4096px 이하). 저장한 주소를 돌려준다 */
    @PostMapping("/members/me/sites/{id}/images")
    public ApiResponse<Map<String, String>> addImage(@AuthenticationPrincipal Long memberId, @PathVariable String id,
                                                     @RequestPart("image") MultipartFile image) {
        return ApiResponse.ok(Map.of("url", siteService.addImage(memberId, id, image)));
    }

    /**
     * 공개한 개인 웹페이지 (로그인 없이). 주소는 아이디 또는 아이디-번호.
     * 방문자의 브라우저는 매번 "바뀌었는지"만 묻고, 그대로면 본문 없이 304를 받는다 (PageCacheConfig).
     */
    @GetMapping("/pages/{address}")
    public ResponseEntity<ApiResponse<PageResponse>> page(@PathVariable String address) {
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(ApiResponse.ok(siteService.page(address)));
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
