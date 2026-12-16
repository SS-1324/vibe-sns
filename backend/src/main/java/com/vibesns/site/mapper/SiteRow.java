package com.vibesns.site.mapper;

import java.time.LocalDateTime;

/** sites 한 줄 + 주인의 아이디 · 예시 이름표 (주소와 화면 id를 만들 때 쓴다) */
public record SiteRow(Long siteId, Long ownerId, String ownerHandle, String ownerKey, int slot, String templateId,
                      String title, String description, String coverImage, boolean published, String exampleKey,
                      LocalDateTime updatedAt) {
}
