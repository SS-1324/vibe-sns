package com.vibesns.notification.dto;

import java.util.List;

/** 알림 설정: 꺼 둔 알림 종류 */
public record NotificationSettings(List<String> muted) {
}
