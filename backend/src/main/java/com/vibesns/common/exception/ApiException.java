package com.vibesns.common.exception;

import java.util.Map;

/**
 * 서비스에서 "사용자에게 알려 줄 실패"를 던질 때 쓴다. 전역 예외 처리기가 ApiResponse 실패 모양으로 바꾼다.
 * <pre>
 * throw new ApiException(ErrorCode.HANDLE_TAKEN);
 * throw new ApiException(ErrorCode.INVALID_INPUT, Map.of("handle", "영문 소문자로 시작해야 해요."));
 * </pre>
 */
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;
    private final Map<String, String> fieldErrors;

    public ApiException(ErrorCode errorCode) {
        this(errorCode, errorCode.getDefaultMessage(), Map.of());
    }

    public ApiException(ErrorCode errorCode, Map<String, String> fieldErrors) {
        this(errorCode, errorCode.getDefaultMessage(), fieldErrors);
    }

    public ApiException(ErrorCode errorCode, String message, Map<String, String> fieldErrors) {
        super(message);
        this.errorCode = errorCode;
        this.fieldErrors = fieldErrors == null ? Map.of() : Map.copyOf(fieldErrors);
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
