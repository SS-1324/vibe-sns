package com.vibesns.dm.mapper;

/** 내 대화 하나: 상대 · 안 읽은 수 · 마지막 메시지 번호 */
public record ConversationRow(Long conversationId, Long partnerId, String partnerKey, int unread, Long lastMessageId) {
}
