-- 회원. member_id(내부 번호)는 바뀌지 않고, handle(@아이디)은 바꿀 수 있다.
-- 비밀번호는 BCrypt 해시만 저장한다. 원문은 어디에도 저장하지 않는다.
-- MySQL에서는 DB를 utf8mb4로 만든다: CREATE DATABASE vibe_sns CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
-- (같은 SQL을 개발용 H2에서도 돌리기 위해 ENGINE·CHARSET 구문은 쓰지 않는다)
CREATE TABLE members (
    member_id          BIGINT       NOT NULL AUTO_INCREMENT,
    handle             VARCHAR(20)  NULL,
    password_hash      VARCHAR(100) NOT NULL,
    name               VARCHAR(30)  NOT NULL,
    bio                VARCHAR(160) NULL,
    avatar_url         VARCHAR(255) NULL,
    status             VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    failed_login_count INT          NOT NULL DEFAULT 0,
    locked_until       TIMESTAMP    NULL,
    created_at         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at         TIMESTAMP    NULL,
    withdrawn_at       TIMESTAMP    NULL,
    PRIMARY KEY (member_id),
    -- 탈퇴하면 handle을 비워(NULL) 다른 사람이 그 아이디를 쓸 수 있게 한다
    CONSTRAINT uk_members_handle UNIQUE (handle),
    CONSTRAINT chk_members_status CHECK (status IN ('ACTIVE', 'WITHDRAWN'))
);

-- 로그인 유지용 refresh token. 원문은 쿠키로만 주고 DB에는 SHA-256 해시만 저장한다.
CREATE TABLE refresh_tokens (
    refresh_token_id BIGINT      NOT NULL AUTO_INCREMENT,
    member_id        BIGINT      NOT NULL,
    token_hash       CHAR(64)    NOT NULL,
    expires_at       TIMESTAMP   NOT NULL,
    created_at       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (refresh_token_id),
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_member FOREIGN KEY (member_id) REFERENCES members (member_id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_tokens_member ON refresh_tokens (member_id);
