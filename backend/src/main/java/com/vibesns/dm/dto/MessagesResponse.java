package com.vibesns.dm.dto;

import java.util.List;

/** 대화방 메시지 (오래된 순). hasMore: 이보다 오래된 메시지가 더 있는지 */
public record MessagesResponse(List<MessageResponse> messages, boolean hasMore) {
}
