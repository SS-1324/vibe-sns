-- 테마 · 템플릿 · 요금제 · 받은 테마 · 가짜 결제 (T46)
-- 테마 10개 · 템플릿 4개는 화면 mock(themes.json · templates.json)과 같은 값. 디자인은 JSON 글자로 두고, 내보낼 때 서버가 안전 검사를 한다.

CREATE TABLE themes (
    theme_id          VARCHAR(40) PRIMARY KEY,
    name              VARCHAR(60) NOT NULL,
    creator_id        BIGINT NULL,
    official          BOOLEAN NOT NULL DEFAULT FALSE,
    price             INT NOT NULL DEFAULT 0,
    seed_sales        INT NOT NULL DEFAULT 0,
    status            VARCHAR(10) NOT NULL DEFAULT 'pending',
    description       VARCHAR(300) NULL,
    design_json       TEXT NOT NULL,
    created_at        DATE NOT NULL,
    CONSTRAINT fk_themes_creator FOREIGN KEY (creator_id) REFERENCES members (member_id),
    CONSTRAINT chk_themes_status CHECK (status IN ('approved', 'pending', 'rejected')),
    CONSTRAINT chk_themes_price CHECK (price >= 0)
);

CREATE TABLE templates (
    template_id  VARCHAR(40) PRIMARY KEY,
    name         VARCHAR(60) NOT NULL,
    kind         VARCHAR(20) NOT NULL,
    thumbnail    VARCHAR(200) NOT NULL,
    tier         VARCHAR(10) NOT NULL,
    description  VARCHAR(300) NULL,
    sort_order   INT NOT NULL,
    CONSTRAINT chk_templates_tier CHECK (tier IN ('free', 'premium'))
);

ALTER TABLE members ADD COLUMN plan VARCHAR(10) NOT NULL DEFAULT 'free';
ALTER TABLE members ADD CONSTRAINT chk_members_plan CHECK (plan IN ('free', 'premium'));
ALTER TABLE members ADD COLUMN applied_theme_id VARCHAR(40) NULL;
ALTER TABLE members ADD CONSTRAINT fk_members_applied_theme FOREIGN KEY (applied_theme_id) REFERENCES themes (theme_id);

CREATE TABLE owned_themes (
    member_id   BIGINT NOT NULL,
    theme_id    VARCHAR(40) NOT NULL,
    acquired_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_owned_themes PRIMARY KEY (member_id, theme_id),
    CONSTRAINT fk_owned_themes_member FOREIGN KEY (member_id) REFERENCES members (member_id),
    CONSTRAINT fk_owned_themes_theme FOREIGN KEY (theme_id) REFERENCES themes (theme_id)
);

-- 가짜 결제 기록: 실제 돈은 오가지 않는다. 무엇을 얼마에 어떤 방법(예시)으로 샀는지만 남긴다.
CREATE TABLE payments (
    payment_id  BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id   BIGINT NOT NULL,
    item_type   VARCHAR(10) NOT NULL,
    item_id     VARCHAR(40) NOT NULL,
    amount      INT NOT NULL,
    method      VARCHAR(10) NOT NULL,
    created_at  TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_payments_member FOREIGN KEY (member_id) REFERENCES members (member_id),
    CONSTRAINT chk_payments_item CHECK (item_type IN ('plan', 'theme'))
);

CREATE INDEX idx_payments_member ON payments (member_id, created_at);

INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('lavender-mist', '라벤더 미스트', NULL, TRUE, 0, 5210, 'approved', '기본보다 한층 부드러운 보랏빛. 처음 바꿔 보기 좋은 테마.',
        '{"colors":{"background":"#F7F4FF","surface":"#EEE8FF","text":"#231C3D","subText":"#6F6890","border":"#E0D8FA","point":"#8B6CFF","onPoint":"#FFFFFF"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":null},"iconStyle":"line","character":null}', DATE '2026-10-01');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('midnight', '미드나잇', NULL, TRUE, 0, 4380, 'approved', '별이 뜬 밤하늘. 눈이 편한 어두운 테마.',
        '{"colors":{"background":"#0F1226","surface":"#1B2040","text":"#EEF0FF","subText":"#9AA0C8","border":"#2A3060","point":"#7AA2FF","onPoint":"#0F1226"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":"/mock/bg/stars.svg"},"iconStyle":"filled","character":null,"composeButton":"/mock/theme-midnight/compose.svg","defaultAvatar":"/mock/theme-midnight/avatar.svg","navIcons":{"home":"/mock/theme-midnight/nav-home.svg","search":"/mock/theme-midnight/nav-search.svg","theme":"/mock/theme-midnight/nav-theme.svg","create":"/mock/theme-midnight/nav-create.svg","dm":"/mock/theme-midnight/nav-dm.svg","site":"/mock/theme-midnight/nav-site.svg","profile":"/mock/theme-midnight/nav-profile.svg"}}', DATE '2026-10-15');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('forest-note', '포레스트 노트', NULL, TRUE, 1500, 1260, 'approved', '종이 노트 위 나뭇잎. 명조체로 차분하게.',
        '{"colors":{"background":"#F6F3E8","surface":"#ECE6D2","text":"#2F3A2A","subText":"#6B7360","border":"#DCD4BA","point":"#6A994E","onPoint":"#FFFFFF"},"font":{"family":"''AppleMyungjo'', ''Batang'', ''Noto Serif KR'', serif"},"background":{"image":"/mock/bg/leaves.svg"},"iconStyle":"line","character":null,"composeButton":"/mock/theme-forest-note/compose.svg","defaultAvatar":"/mock/theme-forest-note/avatar.svg","navIcons":{"home":"/mock/theme-forest-note/nav-home.svg","search":"/mock/theme-forest-note/nav-search.svg","theme":"/mock/theme-forest-note/nav-theme.svg","create":"/mock/theme-forest-note/nav-create.svg","dm":"/mock/theme-forest-note/nav-dm.svg","site":"/mock/theme-forest-note/nav-site.svg","profile":"/mock/theme-forest-note/nav-profile.svg"}}', DATE '2026-11-05');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('neon-grid', '네온 그리드', NULL, TRUE, 2500, 980, 'approved', '격자와 네온. 코딩하는 기분이 나는 테마.',
        '{"colors":{"background":"#0B0F14","surface":"#141B24","text":"#E6FFFA","subText":"#7FA9A1","border":"#1F2C38","point":"#00F5D4","onPoint":"#0B0F14"},"font":{"family":"''Consolas'', ''D2Coding'', ''Menlo'', monospace"},"background":{"image":"/mock/bg/grid.svg"},"iconStyle":"rounded","character":null,"composeButton":"/mock/theme-neon-grid/compose.svg","defaultAvatar":"/mock/theme-neon-grid/avatar.svg","navIcons":{"home":"/mock/theme-neon-grid/nav-home.svg","search":"/mock/theme-neon-grid/nav-search.svg","theme":"/mock/theme-neon-grid/nav-theme.svg","create":"/mock/theme-neon-grid/nav-create.svg","dm":"/mock/theme-neon-grid/nav-dm.svg","site":"/mock/theme-neon-grid/nav-site.svg","profile":"/mock/theme-neon-grid/nav-profile.svg"}}', DATE '2026-11-20');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('bunny-milk', '토끼 우유', (SELECT member_id FROM members WHERE example_key = 'minji'), FALSE, 2000, 2140, 'approved', '분홍 땡땡이와 토끼 캐릭터. 빈 화면마다 토끼가 인사해요.',
        '{"colors":{"background":"#FFF5F8","surface":"#FFE6EE","text":"#4A2333","subText":"#A0707F","border":"#FFD3E0","point":"#FF6F91","onPoint":"#FFFFFF"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":"/mock/bg/dots.svg"},"iconStyle":"rounded","character":"/mock/characters/bunny.svg","composeButton":"/mock/theme-bunny-milk/compose.svg","defaultAvatar":"/mock/theme-bunny-milk/avatar.svg","navIcons":{"home":"/mock/theme-bunny-milk/nav-home.svg","search":"/mock/theme-bunny-milk/nav-search.svg","theme":"/mock/theme-bunny-milk/nav-theme.svg","create":"/mock/theme-bunny-milk/nav-create.svg","dm":"/mock/theme-bunny-milk/nav-dm.svg","site":"/mock/theme-bunny-milk/nav-site.svg","profile":"/mock/theme-bunny-milk/nav-profile.svg"}}', DATE '2026-11-28');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('bear-cafe', '곰돌이 카페', (SELECT member_id FROM members WHERE example_key = 'doyun'), FALSE, 0, 1890, 'approved', '따뜻한 커피색과 곰돌이 바리스타.',
        '{"colors":{"background":"#FBF6F0","surface":"#F1E6D8","text":"#3B2A1E","subText":"#8A715C","border":"#E5D4BF","point":"#B5733C","onPoint":"#FFFFFF"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":null},"iconStyle":"filled","character":"/mock/characters/bear.svg","composeButton":"/mock/theme-bear-cafe/compose.svg","defaultAvatar":"/mock/theme-bear-cafe/avatar.svg","navIcons":{"home":"/mock/theme-bear-cafe/nav-home.svg","search":"/mock/theme-bear-cafe/nav-search.svg","theme":"/mock/theme-bear-cafe/nav-theme.svg","create":"/mock/theme-bear-cafe/nav-create.svg","dm":"/mock/theme-bear-cafe/nav-dm.svg","site":"/mock/theme-bear-cafe/nav-site.svg","profile":"/mock/theme-bear-cafe/nav-profile.svg"}}', DATE '2026-11-25');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('robot-friend', '로봇 친구', (SELECT member_id FROM members WHERE example_key = 'haneul'), FALSE, 1200, 214, 'approved', 'AI 친구 같은 로봇이 함께하는 파란 테마.',
        '{"colors":{"background":"#F3F5FF","surface":"#E4E8FF","text":"#1A1E3D","subText":"#666C9A","border":"#D3D9FF","point":"#3A0CA3","onPoint":"#FFFFFF"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":null},"iconStyle":"rounded","character":"/mock/characters/robot.svg","composeButton":"/mock/theme-robot-friend/compose.svg","defaultAvatar":"/mock/theme-robot-friend/avatar.svg","navIcons":{"home":"/mock/theme-robot-friend/nav-home.svg","search":"/mock/theme-robot-friend/nav-search.svg","theme":"/mock/theme-robot-friend/nav-theme.svg","create":"/mock/theme-robot-friend/nav-create.svg","dm":"/mock/theme-robot-friend/nav-dm.svg","site":"/mock/theme-robot-friend/nav-site.svg","profile":"/mock/theme-robot-friend/nav-profile.svg"}}', DATE '2026-11-18');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('sunset-pop', '선셋 팝', (SELECT member_id FROM members WHERE example_key = 'sora'), FALSE, 0, 760, 'approved', '주황과 보라 사이, 노을 그라데이션 느낌.',
        '{"colors":{"background":"#FFF4EC","surface":"#FFE3D1","text":"#3D1F2E","subText":"#9A6A70","border":"#FFD0B5","point":"#F2545B","onPoint":"#FFFFFF"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":null},"iconStyle":"line","character":null}', DATE '2026-12-01');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('spring-picnic', '봄 소풍', (SELECT member_id FROM members WHERE example_key = 'haneul'), FALSE, 1000, 0, 'pending', '연두색 돗자리와 꽃잎. 심사 대기 중.',
        '{"colors":{"background":"#F7FFF2","surface":"#E8F8DC","text":"#24361A","subText":"#6E8560","border":"#D5EDC4","point":"#5FB33B","onPoint":"#FFFFFF"},"font":{"family":"-apple-system, BlinkMacSystemFont, ''Apple SD Gothic Neo'', ''Malgun Gothic'', sans-serif"},"background":{"image":null},"iconStyle":"line","character":null}', DATE '2026-12-02');
INSERT INTO themes (theme_id, name, creator_id, official, price, seed_sales, status, description, design_json, created_at)
VALUES ('glitch', '글리치', (SELECT member_id FROM members WHERE example_key = 'haneul'), FALSE, 1500, 0, 'rejected', '깨진 화면 느낌의 실험 테마.',
        '{"colors":{"background":"#1A1A1A","surface":"#222222","text":"#3A3A3A","subText":"#333333","border":"#2A2A2A","point":"#FF00AA","onPoint":"#FFFFFF"},"font":{"family":"''Consolas'', ''Menlo'', monospace"},"background":{"image":null},"iconStyle":"rounded","character":null}', DATE '2026-11-10');

INSERT INTO templates (template_id, name, kind, thumbnail, tier, description, sort_order)
VALUES ('gallery', '영상·그림 갤러리', 'gallery', '/mock/templates/gallery.svg', 'free', '그림과 영상을 격자로 보여 주는 갤러리.', 0);
INSERT INTO templates (template_id, name, kind, thumbnail, tier, description, sort_order)
VALUES ('blog', '블로그', 'blog', '/mock/templates/blog.svg', 'free', '긴 글을 차곡차곡 쌓는 블로그.', 1);
INSERT INTO templates (template_id, name, kind, thumbnail, tier, description, sort_order)
VALUES ('portfolio', '포트폴리오 + 디자인', 'portfolio', '/mock/templates/portfolio.svg', 'premium', '나를 소개하고 작업물을 보여 주는 포트폴리오.', 2);
INSERT INTO templates (template_id, name, kind, thumbnail, tier, description, sort_order)
VALUES ('game', '게임', 'game', '/mock/templates/game.svg', 'premium', 'AI로 만든 미니게임을 올리는 게임 페이지.', 3);
