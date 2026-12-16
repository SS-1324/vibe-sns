package com.vibesns.theme.dto;

/** 웹사이트 템플릿 (화면 mock templates.json과 같은 이름). tier: free · premium */
public record TemplateResponse(String id, String name, String kind, String thumbnail, String tier, String description) {
}
