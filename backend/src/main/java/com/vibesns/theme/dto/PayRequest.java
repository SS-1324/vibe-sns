package com.vibesns.theme.dto;

/** 가짜 결제: 방법(예시)만 받는다. 카드 번호 같은 결제 정보는 받지도 저장하지도 않는다. */
public record PayRequest(String method) {
}
