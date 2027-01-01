package com.vibesns.site.dto;

import java.util.List;

/** 공개 페이지 하나: 공개된 내용 + 주인 이름 + "내 SNS 글" 블록에 보일 최근 글 (블록이 없으면 빈 목록) */
public record PageResponse(SiteResponse site, Owner owner, List<Post> posts) {

    public record Owner(String handle, String name) {
    }

    public record Post(String id, String text, List<String> photos, String createdAt) {
    }
}
