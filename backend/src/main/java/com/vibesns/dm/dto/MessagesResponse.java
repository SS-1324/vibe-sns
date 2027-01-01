package com.vibesns.dm.dto;

import java.util.List;

/** 대화방 메시지 (오래된 순). hasMore: 같은 방향으로 더 있는지 (after로 물으면 더 새 메시지, 아니면 더 오래된 메시지) */
public record MessagesResponse(List<MessageResponse> messages, boolean hasMore) {
}
