package com.vibesns.site.dto;

/** 대표 사이트. null이면 "처음 만든 사이트"로 되돌린다 */
public record MainSiteRequest(String siteId) {
}
