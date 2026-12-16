package com.vibesns.site.dto;

/**
 * 사이트 하나 (화면 mock sites.json과 같은 이름).
 * id: 예시 사이트는 이름표(site-minji), 새로 만든 사이트는 s-번호. subdomain은 주인의 지금 아이디로 만든다.
 */
public record SiteResponse(String id, String ownerId, String templateId, String title, String description,
                           String coverImage, String subdomain, boolean published, String updatedAt) {
}
