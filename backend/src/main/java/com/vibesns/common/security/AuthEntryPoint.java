package com.vibesns.common.security;

import com.vibesns.common.exception.ApiException;
import com.vibesns.common.exception.ErrorCode;
import com.vibesns.common.response.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/**
 * 보안 필터 단계에서 막힌 요청의 응답을 만든다 (컨트롤러 예외 처리기를 거치지 않으므로 여기서 같은 모양으로 쓴다).
 * 로그인이 필요한데 없음 → 401, 권한 없음 → 403.
 */
@Component
public class AuthEntryPoint implements AuthenticationEntryPoint, AccessDeniedHandler {

    /** 토큰 필터가 실패 이유(TOKEN_EXPIRED 등)를 남겨 두는 요청 속성 이름 */
    public static final String AUTH_ERROR = "vibe.authError";

    private final ObjectMapper objectMapper;

    public AuthEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException e)
            throws IOException {
        Object reason = request.getAttribute(AUTH_ERROR);
        ErrorCode code = reason instanceof ApiException apiException ? apiException.getErrorCode() : ErrorCode.AUTH_REQUIRED;
        write(response, code);
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException e)
            throws IOException {
        write(response, ErrorCode.FORBIDDEN);
    }

    private void write(HttpServletResponse response, ErrorCode code) throws IOException {
        response.setStatus(code.getStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getWriter(), ApiResponse.fail(code.name(), code.getDefaultMessage(), Map.of()));
    }
}
