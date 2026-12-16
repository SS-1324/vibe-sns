-- 알림 (T45). 받는 사람(recipient)에게 actor가 한 일(type)을 알린다.
-- type: like · repost · quote · follow. post_id: 좋아요 · 리포스트는 그 글, 인용은 새로 쓴 인용 글, 팔로우는 없음.
CREATE TABLE notifications (
    notification_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id    BIGINT NOT NULL,
    actor_id        BIGINT NOT NULL,
    type            VARCHAR(20) NOT NULL,
    post_id         BIGINT NULL,
    created_at      TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    read_at         TIMESTAMP(6) NULL,
    CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_id) REFERENCES members (member_id),
    CONSTRAINT fk_notifications_actor FOREIGN KEY (actor_id) REFERENCES members (member_id),
    CONSTRAINT fk_notifications_post FOREIGN KEY (post_id) REFERENCES posts (post_id),
    CONSTRAINT chk_notifications_type CHECK (type IN ('like', 'repost', 'quote', 'follow'))
);

CREATE INDEX idx_notifications_recipient ON notifications (recipient_id, created_at);

-- 알림 설정: 회원이 꺼 둔 알림 종류 (없으면 모두 받음)
CREATE TABLE notification_mutes (
    member_id BIGINT NOT NULL,
    type      VARCHAR(20) NOT NULL,
    CONSTRAINT pk_notification_mutes PRIMARY KEY (member_id, type),
    CONSTRAINT fk_notification_mutes_member FOREIGN KEY (member_id) REFERENCES members (member_id)
);
