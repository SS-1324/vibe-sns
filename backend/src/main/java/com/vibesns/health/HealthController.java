package com.vibesns.health;

import com.vibesns.common.response.ApiResponse;
import java.time.Instant;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** 상태 확인. 화면이 "서버가 켜져 있는지"를 확인할 때 부른다. DB까지 연결되는지 한 번 물어본다. */
@RestController
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/api/v1/health")
    public ApiResponse<Map<String, Object>> health() {
        jdbcTemplate.queryForObject("SELECT 1", Integer.class);
        return ApiResponse.ok(Map.of("status", "ok", "time", Instant.now().toString()));
    }
}
