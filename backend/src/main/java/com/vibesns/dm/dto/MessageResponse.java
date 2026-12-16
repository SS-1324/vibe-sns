package com.vibesns.dm.dto;

/**
 * 메시지 하나 (화면 mock conversations.json과 같은 모양).
 * id: "d-번호". kind: text · photo · post. content: 글자 / 예시 이미지 경로 / 공유한 글 id. time: ISO 시각
 */
public record MessageResponse(String id, String sender, String kind, String content, String time) {
}
