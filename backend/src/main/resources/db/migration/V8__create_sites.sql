-- 웹사이트 (T47). 주소는 저장하지 않고 "몇 번째 사이트인지(slot)"만 둔다.
-- 주소 = slot 1이면 아이디.vibe-sns.app, 2부터 아이디-2.vibe-sns.app → 아이디를 바꾸면 주소도 함께 바뀐다.
CREATE TABLE sites (
    site_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    owner_id     BIGINT NOT NULL,
    slot         INT NOT NULL,
    template_id  VARCHAR(40) NOT NULL,
    title        VARCHAR(40) NOT NULL,
    description  VARCHAR(100) NOT NULL DEFAULT '',
    cover_image  VARCHAR(200) NULL,
    published    BOOLEAN NOT NULL DEFAULT FALSE,
    example_key  VARCHAR(40) NULL,
    created_at   TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at   TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_sites_owner FOREIGN KEY (owner_id) REFERENCES members (member_id),
    CONSTRAINT fk_sites_template FOREIGN KEY (template_id) REFERENCES templates (template_id),
    CONSTRAINT uk_sites_slot UNIQUE (owner_id, slot),
    CONSTRAINT uk_sites_example_key UNIQUE (example_key),
    CONSTRAINT chk_sites_slot CHECK (slot BETWEEN 1 AND 5)
);

-- 프로필 헤더에 올라갈 대표 사이트 (NULL이면 처음 만든 사이트)
ALTER TABLE members ADD COLUMN main_site_id BIGINT NULL;
ALTER TABLE members ADD CONSTRAINT fk_members_main_site FOREIGN KEY (main_site_id) REFERENCES sites (site_id);

-- 예시 회원의 요금제 (화면 mock users.json과 같은 값)
UPDATE members SET plan = 'premium' WHERE example_key IN ('minji', 'jiho');

-- 예시 사이트 3개 (화면 mock sites.json과 같은 값)
INSERT INTO sites (owner_id, slot, template_id, title, description, cover_image, published, example_key)
VALUES ((SELECT member_id FROM members WHERE example_key = 'minji'), 1, 'gallery', '민지의 토끼 그림방',
        '토끼 그림과 테마 작업 기록.', '/mock/photos/p4.svg', TRUE, 'site-minji');
INSERT INTO sites (owner_id, slot, template_id, title, description, cover_image, published, example_key)
VALUES ((SELECT member_id FROM members WHERE example_key = 'jiho'), 1, 'game', '점프 고양이',
        'AI랑 만든 점프 게임.', '/mock/photos/p12.svg', TRUE, 'site-jiho');
INSERT INTO sites (owner_id, slot, template_id, title, description, cover_image, published, example_key)
VALUES ((SELECT member_id FROM members WHERE example_key = 'pixelbear'), 1, 'gallery', '픽셀베어 갤러리',
        '한 달에 16장, 픽셀 아트 모음.', '/mock/photos/p1.svg', TRUE, 'site-pixelbear');
