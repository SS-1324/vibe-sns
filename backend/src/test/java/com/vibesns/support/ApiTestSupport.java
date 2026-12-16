package com.vibesns.support;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

/** API 테스트 공통: 앱 전체 + 보안 필터 + 메모리 H2(Flyway 적용). 테스트마다 DB 변경을 되돌린다. */
@SpringBootTest
@Transactional
public abstract class ApiTestSupport {

    @Autowired
    protected WebApplicationContext context;

    @Autowired
    protected JdbcTemplate jdbcTemplate;

    protected MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    protected static String json(String handle, String name, String password) {
        return """
                {"handle":"%s","name":"%s","password":"%s","agreeTerms":true}""".formatted(handle, name, password);
    }
}
