package com.vibesns.common.exception;

import org.springframework.http.HttpStatus;

/**
 * 오류 코드 · HTTP 상태 · 화면에 보여 줄 기본 문구를 한곳에서 관리한다.
 * 화면은 코드 이름으로 분기하므로, 이미 쓰는 이름은 바꾸지 않는다.
 */
public enum ErrorCode {

    // 인증
    AUTH_REQUIRED(HttpStatus.UNAUTHORIZED, "로그인이 필요해요."),

    // 회원
    HANDLE_TAKEN(HttpStatus.CONFLICT, "이미 쓰는 아이디예요."),

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력한 내용을 확인해 주세요."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "찾을 수 없어요."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "지원하지 않는 요청이에요."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "권한이 없어요."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");

    private final HttpStatus status;
    private final String defaultMessage;

    ErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getDefaultMessage() {
        return defaultMessage;
    }
}
