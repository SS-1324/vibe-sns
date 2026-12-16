-- 글. 화면 id는 "p-" + post_id. 인용한 글(quote_of)은 서버 글("p-12") 또는 화면의 예시 글("post-2") id를 그대로 저장한다.
CREATE TABLE posts (
    post_id    BIGINT       NOT NULL AUTO_INCREMENT,
    member_id  BIGINT       NOT NULL,
    text       VARCHAR(200) NOT NULL DEFAULT '',
    quote_of   VARCHAR(40)  NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id),
    CONSTRAINT fk_posts_member FOREIGN KEY (member_id) REFERENCES members (member_id)
);

CREATE INDEX idx_posts_member ON posts (member_id, post_id);

-- 글에 붙은 사진 (순서대로, 한 글에 10장까지)
CREATE TABLE post_images (
    post_image_id BIGINT       NOT NULL AUTO_INCREMENT,
    post_id       BIGINT       NOT NULL,
    url           VARCHAR(255) NOT NULL,
    sort_order    INT          NOT NULL,
    PRIMARY KEY (post_image_id),
    CONSTRAINT uk_post_images_order UNIQUE (post_id, sort_order),
    CONSTRAINT fk_post_images_post FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE
);

-- 좋아요 · 리포스트: (글, 회원)을 기본 키로 해서 같은 사람이 두 번 할 수 없다
CREATE TABLE post_likes (
    post_id    BIGINT    NOT NULL,
    member_id  BIGINT    NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, member_id),
    CONSTRAINT fk_post_likes_post FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE,
    CONSTRAINT fk_post_likes_member FOREIGN KEY (member_id) REFERENCES members (member_id)
);

CREATE TABLE post_reposts (
    post_id    BIGINT    NOT NULL,
    member_id  BIGINT    NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (post_id, member_id),
    CONSTRAINT fk_post_reposts_post FOREIGN KEY (post_id) REFERENCES posts (post_id) ON DELETE CASCADE,
    CONSTRAINT fk_post_reposts_member FOREIGN KEY (member_id) REFERENCES members (member_id)
);

CREATE INDEX idx_post_reposts_time ON post_reposts (created_at);
