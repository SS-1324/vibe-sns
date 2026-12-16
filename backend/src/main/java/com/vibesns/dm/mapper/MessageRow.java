package com.vibesns.dm.mapper;

import java.time.LocalDateTime;

/** 메시지 한 줄 + 보낸 사람 · 공유한 글의 예시 이름표 (화면 id를 만들 때 쓴다) */
public record MessageRow(Long messageId, Long conversationId, Long senderId, String senderKey, String kind,
                         String content, Long postId, String postKey, LocalDateTime createdAt) {
}
