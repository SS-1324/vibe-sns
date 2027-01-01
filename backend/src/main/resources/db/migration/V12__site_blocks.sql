-- 11차 개인 웹페이지: 블록으로 꾸미기, 작성 중인 내용과 공개된 내용 나누기, 사이트 사진

-- 작성 중인 내용 (title · description · cover_image도 작성 중인 값이다)
ALTER TABLE sites ADD COLUMN blocks TEXT NULL;
ALTER TABLE sites ADD COLUMN theme_id VARCHAR(40) NULL;
-- 방문자에게 보이는 내용: "공개하기"를 누른 순간의 복사본 (published가 FALSE면 모두 NULL)
ALTER TABLE sites ADD COLUMN live_title VARCHAR(40) NULL;
ALTER TABLE sites ADD COLUMN live_description VARCHAR(100) NULL;
ALTER TABLE sites ADD COLUMN live_cover_image VARCHAR(200) NULL;
ALTER TABLE sites ADD COLUMN live_blocks TEXT NULL;
ALTER TABLE sites ADD COLUMN live_theme_id VARCHAR(40) NULL;
ALTER TABLE sites ADD CONSTRAINT fk_sites_theme FOREIGN KEY (theme_id) REFERENCES themes (theme_id);
ALTER TABLE sites ADD CONSTRAINT fk_sites_live_theme FOREIGN KEY (live_theme_id) REFERENCES themes (theme_id);

-- 사이트에 올린 사진. 어느 사이트 것인지 알아야 남의 사진 주소를 쓰는 것을 막고, 지울 때 파일도 지울 수 있다
CREATE TABLE site_images (
    image_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    site_id     BIGINT NOT NULL,
    url         VARCHAR(200) NOT NULL,
    created_at  TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_site_images_site FOREIGN KEY (site_id) REFERENCES sites (site_id) ON DELETE CASCADE,
    CONSTRAINT uk_site_images_url UNIQUE (url)
);

-- 게임 템플릿은 소개 페이지로 (실제 게임 올리기는 코드 기능이 생긴 뒤)
UPDATE templates SET name = '게임 소개', description = '내가 만든 게임을 소개하고 링크로 연결하는 페이지.' WHERE template_id = 'game';

-- 예시 사이트 3개의 블록
UPDATE sites SET blocks = '[{"id":"b1","type":"heading","text":"토끼 그림"},{"id":"b2","type":"gallery","images":["/mock/photos/p4.svg","/mock/photos/p1.svg","/mock/photos/p3.svg","/mock/photos/p7.svg"]},{"id":"b3","type":"text","text":"토끼를 그리고, 그 그림으로 테마를 만들어요."},{"id":"b4","type":"divider"},{"id":"b5","type":"heading","text":"최근 소식"},{"id":"b6","type":"posts"}]'
WHERE example_key = 'site-minji';
UPDATE sites SET blocks = '[{"id":"b1","type":"heading","text":"점프 고양이"},{"id":"b2","type":"image","src":"/mock/photos/p12.svg","caption":"장애물을 뛰어넘는 고양이"},{"id":"b3","type":"text","text":"AI랑 같이 만든 점프 게임이에요."}]'
WHERE example_key = 'site-jiho';
UPDATE sites SET blocks = '[{"id":"b1","type":"heading","text":"픽셀 아트"},{"id":"b2","type":"gallery","images":["/mock/photos/p1.svg","/mock/photos/p2.svg","/mock/photos/p5.svg","/mock/photos/p6.svg","/mock/photos/p9.svg","/mock/photos/p10.svg"]}]'
WHERE example_key = 'site-pixelbear';

UPDATE sites SET blocks = '[]' WHERE blocks IS NULL;
-- 이미 공개한 사이트는 지금 내용 그대로 공개된 상태로 둔다
UPDATE sites SET live_title = title, live_description = description, live_cover_image = cover_image, live_blocks = blocks
WHERE published = TRUE;
