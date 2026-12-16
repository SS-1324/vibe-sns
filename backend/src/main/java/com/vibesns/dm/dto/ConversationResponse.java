package com.vibesns.dm.dto;

/** 대화 목록의 한 줄: 상대 · 안 읽은 수 · 마지막 메시지 */
public record ConversationResponse(String partner, int unread, MessageResponse last) {
}
