-- DM (T48). 1:1 대화 하나 = 두 회원 짝 하나. member_a < member_b로 저장해서 같은 짝이 두 번 생기지 않게 한다.
-- 읽음 위치: 각자 마지막으로 읽은 메시지 번호 (그보다 큰, 상대가 보낸 메시지 = 안 읽은 메시지)
CREATE TABLE dm_conversations (
    conversation_id  BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_a         BIGINT NOT NULL,
    member_b         BIGINT NOT NULL,
    read_a           BIGINT NOT NULL DEFAULT 0,
    read_b           BIGINT NOT NULL DEFAULT 0,
    created_at       TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_dm_conv_a FOREIGN KEY (member_a) REFERENCES members (member_id),
    CONSTRAINT fk_dm_conv_b FOREIGN KEY (member_b) REFERENCES members (member_id),
    CONSTRAINT uk_dm_conv_pair UNIQUE (member_a, member_b),
    CONSTRAINT chk_dm_conv_order CHECK (member_a < member_b)
);

CREATE INDEX idx_dm_conv_b ON dm_conversations (member_b);

-- kind: text(글자) · photo(예시 이미지 경로) · post(공유한 글 → post_id)
CREATE TABLE dm_messages (
    message_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    conversation_id  BIGINT NOT NULL,
    sender_id        BIGINT NOT NULL,
    kind             VARCHAR(10) NOT NULL,
    content          VARCHAR(500) NULL,
    post_id          BIGINT NULL,
    created_at       TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_dm_msg_conv FOREIGN KEY (conversation_id) REFERENCES dm_conversations (conversation_id),
    CONSTRAINT fk_dm_msg_sender FOREIGN KEY (sender_id) REFERENCES members (member_id),
    CONSTRAINT fk_dm_msg_post FOREIGN KEY (post_id) REFERENCES posts (post_id),
    CONSTRAINT chk_dm_msg_kind CHECK (kind IN ('text', 'photo', 'post'))
);

CREATE INDEX idx_dm_msg_conv ON dm_messages (conversation_id, message_id);
