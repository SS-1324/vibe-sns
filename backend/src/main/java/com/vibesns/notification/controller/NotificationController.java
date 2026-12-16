package com.vibesns.notification.controller;

import com.vibesns.common.response.ApiResponse;
import com.vibesns.notification.dto.NotificationResponse;
import com.vibesns.notification.dto.NotificationSettings;
import com.vibesns.notification.dto.UnreadCount;
import com.vibesns.notification.service.NotificationService;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 내 알림 API (/api/v1/notifications). 모두 로그인 필요 */
@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ApiResponse<List<NotificationResponse>> list(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(notificationService.list(memberId));
    }

    @GetMapping("/unread-count")
    public ApiResponse<UnreadCount> unread(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(notificationService.unread(memberId));
    }

    @PostMapping("/read-all")
    public ApiResponse<UnreadCount> readAll(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(notificationService.readAll(memberId));
    }

    @GetMapping("/settings")
    public ApiResponse<NotificationSettings> settings(@AuthenticationPrincipal Long memberId) {
        return ApiResponse.ok(notificationService.settings(memberId));
    }

    @PutMapping("/settings")
    public ApiResponse<NotificationSettings> saveSettings(@AuthenticationPrincipal Long memberId,
                                                         @RequestBody NotificationSettings body) {
        return ApiResponse.ok(notificationService.saveSettings(memberId, body.muted()));
    }
}
