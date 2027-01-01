package com.vibesns.site.dto;

import tools.jackson.databind.JsonNode;

/** 편집(자동 저장). null인 칸은 그대로 둔다. themeId "default"는 템플릿 기본색 */
public record UpdateSiteRequest(String title, String description, String coverImage, JsonNode blocks, String themeId) {
}
