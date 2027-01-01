package com.vibesns.site.mapper;

import java.time.LocalDateTime;

/**
 * sites 한 줄 + 주인의 아이디 · 예시 이름표 (주소와 화면 id를 만들 때 쓴다).
 * 칸 순서는 SiteMapper.xml의 columns와 같아야 한다. live가 붙은 칸은 방문자에게 보이는 공개본.
 */
public record SiteRow(Long siteId, Long ownerId, String ownerHandle, String ownerKey, String ownerName, int slot,
                      String templateId, String title, String description, String coverImage, String blocks, String themeId,
                      boolean published, String liveTitle, String liveDescription, String liveCoverImage,
                      String liveBlocks, String liveThemeId, String exampleKey, LocalDateTime updatedAt) {
}
