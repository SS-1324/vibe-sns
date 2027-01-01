package com.vibesns.notification.service;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.member.dto.MemberResponse;
import com.vibesns.notification.dto.NotificationResponse;
import com.vibesns.notification.dto.NotificationSettings;
import com.vibesns.notification.dto.UnreadCount;
import com.vibesns.notification.mapper.NotificationMapper;
import com.vibesns.notification.mapper.NotificationRow;
import com.vibesns.post.dto.PostResponse;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 알림 (PRD F16). 자기 자신에게는 만들지 않고, 하던 일을 취소하면 그 알림도 지운다. */
@Service
public class NotificationService {

    public static final String LIKE = "like";
    public static final String REPOST = "repost";
    public static final String QUOTE = "quote";
    public static final String FOLLOW = "follow";

    /** 설정에서 끌 수 있는 종류 (테마 판매 · 심사는 데모에만 있는 예시 알림) */
    public static final Set<String> MUTABLE = Set.of(LIKE, REPOST, QUOTE, FOLLOW, "theme_sale", "theme_review");

    /** 한 번에 보여 주는 알림 수 */
    public static final int LIST_LIMIT = 50;

    private final NotificationMapper notificationMapper;

    public NotificationService(NotificationMapper notificationMapper) {
        this.notificationMapper = notificationMapper;
    }

    public void notify(Long recipientId, Long actorId, String type, Long postId) {
        if (recipientId == null || recipientId.equals(actorId)) return;
        notificationMapper.insert(recipientId, actorId, type, postId);
    }

    public void withdraw(Long recipientId, Long actorId, String type, Long postId) {
        if (recipientId == null || recipientId.equals(actorId)) return;
        notificationMapper.delete(recipientId, actorId, type, postId);
    }

    /** 글을 지울 때 */
    public void forgetPost(Long postId) {
        notificationMapper.deleteByPost(postId);
    }

    public List<NotificationResponse> list(Long memberId) {
        return notificationMapper.findFor(memberId, LIST_LIMIT).stream().map(NotificationService::toResponse).toList();
    }

    public UnreadCount unread(Long memberId) {
        return new UnreadCount(notificationMapper.countUnread(memberId));
    }

    @Transactional
    public UnreadCount readAll(Long memberId) {
        notificationMapper.readAll(memberId);
        return unread(memberId);
    }

    public NotificationSettings settings(Long memberId) {
        return new NotificationSettings(notificationMapper.findMuted(memberId));
    }

    @Transactional
    public NotificationSettings saveSettings(Long memberId, List<String> muted) {
        Set<String> types = new LinkedHashSet<>(muted == null ? List.of() : muted);
        if (!MUTABLE.containsAll(types)) {
            throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("muted", "알 수 없는 알림 종류가 있어요."));
        }
        notificationMapper.deleteMuted(memberId);
        types.forEach(type -> notificationMapper.insertMuted(memberId, type));
        return settings(memberId);
    }

    /** 탈퇴할 때 */
    public void forget(Long memberId) {
        notificationMapper.deleteAllOf(memberId);
        notificationMapper.deleteMuted(memberId);
    }

    private static NotificationResponse toResponse(NotificationRow row) {
        String actor = MemberResponse.publicId(row.actorId(), row.actorKey());
        NotificationResponse.Target target = row.postId() == null
                ? new NotificationResponse.Target("user", actor)
                : new NotificationResponse.Target("post", PostResponse.publicId(row.postId(), row.postKey()));
        return new NotificationResponse("n-" + row.notificationId(), row.type(), actor, target, iso(row.createdAt()),
                row.readAt() != null);
    }

    private static String iso(LocalDateTime time) {
        return time.atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
    }
}
