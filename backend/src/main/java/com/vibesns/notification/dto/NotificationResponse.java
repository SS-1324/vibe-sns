package com.vibesns.notification.dto;

/**
 * 알림 하나 (화면 mock notifications.json과 같은 이름). 문구는 화면이 type과 보낸 사람 이름으로 만든다.
 * target: 좋아요 · 리포스트 · 인용은 { type: "post", id: 글 id }, 팔로우는 { type: "user", id: 보낸 사람 id }
 */
public record NotificationResponse(String id, String type, String actorId, Target target, String createdAt, boolean read) {

    public record Target(String type, String id) {
    }
}
