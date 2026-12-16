package com.vibesns.theme.mapper;

import java.time.LocalDate;

/** themes 한 줄 + 만든 사람의 예시 이름표 + 판매 수(예시 숫자 + 실제로 받은 수) */
public record ThemeRow(String themeId, String name, Long creatorId, String creatorKey, boolean official, int price,
                       int sales, String status, String rejectReason, String description, String designJson,
                       LocalDate createdAt) {
}
