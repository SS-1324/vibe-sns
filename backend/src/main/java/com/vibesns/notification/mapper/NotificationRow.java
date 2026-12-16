package com.vibesns.notification.mapper;

import java.time.LocalDateTime;

/** 알림 한 줄 + 화면 id를 만들 때 쓰는 예시 이름표 */
public record NotificationRow(Long notificationId, String type, Long actorId, String actorKey, Long postId,
                              String postKey, LocalDateTime createdAt, LocalDateTime readAt) {
}
