package com.vibesns.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/**
 * 모든 API가 돌려주는 한 가지 응답 모양. 화면은 src/api/http.js 한곳에서 이 모양을 해석한다.
 *
 * <pre>
 * 성공: { "success": true,  "data": { ... } }
 * 실패: { "success": false, "error": { "code": "HANDLE_TAKEN", "message": "...", "fieldErrors": { "handle": "..." } } }
 * </pre>
 * 비어 있는 값(성공의 error, 실패의 data, 빈 fieldErrors)은 JSON에서 뺀다.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(boolean success, T data, ErrorBody error) {

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null);
    }

    public static ApiResponse<Void> ok() {
        return new ApiResponse<>(true, null, null);
    }

    public static ApiResponse<Void> fail(String code, String message, Map<String, String> fieldErrors) {
        Map<String, String> errors = (fieldErrors == null || fieldErrors.isEmpty()) ? null : fieldErrors;
        return new ApiResponse<>(false, null, new ErrorBody(code, message, errors));
    }

    /** code는 화면이 분기에 쓰고(예: TOKEN_EXPIRED면 재발급), message는 화면에 그대로 보여 준다. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ErrorBody(String code, String message, Map<String, String> fieldErrors) {
    }
}
