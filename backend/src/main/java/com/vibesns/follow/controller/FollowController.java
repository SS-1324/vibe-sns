package com.vibesns.follow.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.follow.dto.FollowEdge;
import com.vibesns.follow.dto.FollowResponse;
import com.vibesns.follow.service.FollowService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 팔로우 API (/api/v1/follows). 목록은 공개, 팔로우 · 취소는 로그인 필요 */
@RestController
@RequestMapping("/api/v1/follows")
public class FollowController {

    private final FollowService followService;

    public FollowController(FollowService followService) {
        this.followService = followService;
    }

    @GetMapping
    public ApiResponse<List<FollowEdge>> all() {
        return ApiResponse.ok(followService.all());
    }

    @PutMapping("/{userId}")
    public ApiResponse<FollowResponse> follow(@AuthenticationPrincipal Long memberId, @PathVariable String userId) {
        return ApiResponse.ok(followService.follow(memberId, userId, true));
    }

    @DeleteMapping("/{userId}")
    public ApiResponse<FollowResponse> unfollow(@AuthenticationPrincipal Long memberId, @PathVariable String userId) {
        return ApiResponse.ok(followService.follow(memberId, userId, false));
    }
}
