package com.vibesns.site.dto;

import java.util.Map;
import tools.jackson.databind.JsonNode;

/**
 * 사이트 하나 (화면 mock sites.json과 같은 이름).
 * id: 예시 사이트는 이름표(site-minji), 새로 만든 사이트는 s-번호. subdomain은 주인의 지금 아이디로 만든다 (주소는 /w/subdomain).
 * 주인에게는 작성 중인 내용을, 다른 사람에게는 공개된 내용을 담는다.
 * changed: 공개한 뒤에 고쳐서 아직 공개하지 않은 내용이 있는지. design: 입힌 테마의 디자인 (기본색이면 null)
 */
public record SiteResponse(String id, String ownerId, String templateId, String title, String description,
                           String coverImage, JsonNode blocks, String themeId, String themeName,
                           Map<String, Object> design, String subdomain, boolean published, boolean changed,
                           String updatedAt) {
}
