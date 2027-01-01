package com.vibesns.common.exception;

import org.springframework.http.HttpStatus;

/**
 * 오류 코드 · HTTP 상태 · 화면에 보여 줄 기본 문구를 한곳에서 관리한다.
 * 화면은 코드 이름으로 분기하므로, 이미 쓰는 이름은 바꾸지 않는다.
 */
public enum ErrorCode {

    // 인증
    AUTH_REQUIRED(HttpStatus.UNAUTHORIZED, "로그인이 필요해요."),
    TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "로그인이 만료됐어요."),
    TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "로그인 정보가 올바르지 않아요."),
    REFRESH_INVALID(HttpStatus.UNAUTHORIZED, "로그인이 끝났어요. 다시 로그인해 주세요."),
    // 아이디가 없는지 비밀번호가 틀렸는지 구분하지 않는다
    LOGIN_FAILED(HttpStatus.UNAUTHORIZED, "아이디 또는 비밀번호가 맞지 않아요."),
    ACCOUNT_LOCKED(HttpStatus.LOCKED, "비밀번호를 5번 틀려 잠겼어요. 15분 뒤에 다시 시도해 주세요."),

    // 회원
    HANDLE_TAKEN(HttpStatus.CONFLICT, "이미 쓰는 아이디예요."),
    SAME_HANDLE(HttpStatus.BAD_REQUEST, "지금 쓰는 아이디와 같아요."),
    WRONG_PASSWORD(HttpStatus.BAD_REQUEST, "지금 비밀번호가 맞지 않아요."),
    SAME_PASSWORD(HttpStatus.BAD_REQUEST, "지금 비밀번호와 다른 비밀번호를 써 주세요."),

    // 팔로우
    SELF_FOLLOW(HttpStatus.BAD_REQUEST, "자기 자신은 팔로우할 수 없어요."),

    // 테마 · 요금제
    THEME_NOT_OWNED(HttpStatus.FORBIDDEN, "받은 테마만 적용할 수 있어요."),

    // 웹사이트
    SITE_LIMIT(HttpStatus.FORBIDDEN, "지금 요금제로 만들 수 있는 사이트를 모두 만들었어요. 프리미엄에서 더 만들 수 있어요."),
    PREMIUM_TEMPLATE(HttpStatus.FORBIDDEN, "프리미엄 템플릿이에요. 프리미엄에서 쓸 수 있어요."),

    // 이미지
    INVALID_IMAGE(HttpStatus.BAD_REQUEST, "올릴 수 없는 사진이에요."),

    // 공통
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력한 내용을 확인해 주세요."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "찾을 수 없어요."),
    METHOD_NOT_ALLOWED(HttpStatus.METHOD_NOT_ALLOWED, "지원하지 않는 요청이에요."),
    UNSUPPORTED_TYPE(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "지원하지 않는 형식의 요청이에요."),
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
