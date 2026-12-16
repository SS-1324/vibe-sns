package com.vibesns.follow.dto;

/** 팔로우 관계 하나: from이 to를 팔로우한다. id는 화면이 쓰는 회원 id ("m-12" 또는 예시 이름표) */
public record FollowEdge(String from, String to) {
}
