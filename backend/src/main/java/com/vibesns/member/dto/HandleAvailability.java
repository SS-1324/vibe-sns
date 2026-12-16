package com.vibesns.member.dto;

/** 아이디를 쓸 수 있는지. 쓸 수 없으면 message에 이유 */
public record HandleAvailability(boolean available, String message) {
}
