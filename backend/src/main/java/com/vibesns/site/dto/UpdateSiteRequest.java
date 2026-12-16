package com.vibesns.site.dto;

/** 편집(자동 저장). null인 칸은 그대로 둔다 */
public record UpdateSiteRequest(String title, String description, String coverImage) {
}
