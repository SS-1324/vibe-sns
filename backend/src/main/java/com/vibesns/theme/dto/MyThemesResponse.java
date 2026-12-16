package com.vibesns.theme.dto;

import java.util.List;
import java.util.Map;

/**
 * 내 요금제 · 받은 테마 · 적용한 테마.
 * appliedId가 "default"면 기본 테마이고 appliedDesign은 null.
 */
public record MyThemesResponse(String plan, List<String> ownedIds, String appliedId, String appliedName,
                               Map<String, Object> appliedDesign) {
}
