package com.vibesns.site.dto;

import java.util.List;

/** 내 사이트 목록 + 대표 사이트 id (null이면 처음 만든 사이트가 대표) */
public record MySitesResponse(List<SiteResponse> sites, String mainSiteId) {
}
