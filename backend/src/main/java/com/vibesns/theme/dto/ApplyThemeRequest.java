package com.vibesns.theme.dto;

/** 적용할 테마 id. null 또는 "default"면 기본 테마로 되돌린다 */
public record ApplyThemeRequest(String themeId) {
}
