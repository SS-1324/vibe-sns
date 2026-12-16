package com.vibesns.theme.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/**
 * 테마 하나 (화면 mock themes.json과 같은 이름). design은 서버가 안전 검사를 마친 값.
 * rejectReason은 반려된 테마에만 있고, 반려된 테마는 만든 사람에게만 보인다.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ThemeResponse(String id, String name, String creatorId, boolean official, int price, int sales,
                            String status, String rejectReason, String createdAt, String description,
                            Map<String, Object> design) {
}
