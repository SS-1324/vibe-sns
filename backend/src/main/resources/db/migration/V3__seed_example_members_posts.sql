-- 5차 T43: 예시 사용자 · 글 · 리포스트를 서버에 넣는다 (src/mocks와 같은 내용).
-- 예시 회원은 status = 'EXAMPLE' — 로그인할 수 없고(비밀번호 해시 자리에 BCrypt가 아닌 값), 프로필 · 글은 보인다.
-- example_key: 화면이 쓰던 이름표(haneul, post-1)를 그대로 쓰기 위한 칸. 새로 가입한 회원 · 글은 NULL (m-12, p-3).
-- seed_*_count: 예시 글의 좋아요 · 리포스트 숫자(예시값). 화면에는 실제 수에 더해서 보여 준다.

ALTER TABLE members DROP CONSTRAINT chk_members_status;
ALTER TABLE members ADD CONSTRAINT chk_members_status CHECK (status IN ('ACTIVE', 'WITHDRAWN', 'EXAMPLE'));
ALTER TABLE members ADD COLUMN example_key VARCHAR(20) NULL;
ALTER TABLE members ADD CONSTRAINT uk_members_example_key UNIQUE (example_key);

ALTER TABLE posts ADD COLUMN example_key VARCHAR(20) NULL;
ALTER TABLE posts ADD COLUMN seed_like_count INT NOT NULL DEFAULT 0;
ALTER TABLE posts ADD COLUMN seed_repost_count INT NOT NULL DEFAULT 0;
ALTER TABLE posts ADD COLUMN video_thumbnail VARCHAR(255) NULL;
ALTER TABLE posts ADD COLUMN video_duration VARCHAR(10) NULL;
ALTER TABLE posts ADD CONSTRAINT uk_posts_example_key UNIQUE (example_key);

-- 예시 회원
INSERT INTO members (handle, password_hash, name, bio, avatar_url, status, example_key, created_at) VALUES ('haneul', '!example-no-login', '하늘', 'AI랑 그림 그리고 미니게임 만들어요. 코딩은 이제 막 시작!', NULL, 'EXAMPLE', 'haneul', '2026-11-01 09:00:00');
INSERT INTO members (handle, password_hash, name, bio, avatar_url, status, example_key, created_at) VALUES ('minji', '!example-no-login', '민지', '토끼 그리는 사람. 테마도 만들어요.', '/mock/avatars/minji.svg', 'EXAMPLE', 'minji', '2026-11-01 09:00:00');
INSERT INTO members (handle, password_hash, name, bio, avatar_url, status, example_key, created_at) VALUES ('doyun', '!example-no-login', '도윤', '카페 사진과 곰돌이.', NULL, 'EXAMPLE', 'doyun', '2026-11-01 09:00:00');
INSERT INTO members (handle, password_hash, name, bio, avatar_url, status, example_key, created_at) VALUES ('sora', '!example-no-login', '소라', '노을 색을 모읍니다.', '/mock/avatars/sora.svg', 'EXAMPLE', 'sora', '2026-11-01 09:00:00');
INSERT INTO members (handle, password_hash, name, bio, avatar_url, status, example_key, created_at) VALUES ('jiho', '!example-no-login', '지호', '바이브코딩으로 게임 만드는 중.', NULL, 'EXAMPLE', 'jiho', '2026-11-01 09:00:00');
INSERT INTO members (handle, password_hash, name, bio, avatar_url, status, example_key, created_at) VALUES ('pixelbear', '!example-no-login', '픽셀베어', '픽셀 아트 갤러리 운영.', '/mock/avatars/pixelbear.svg', 'EXAMPLE', 'pixelbear', '2026-11-01 09:00:00');

-- 예시 글 (오래된 것부터 넣는다)
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'sora'), '포트폴리오 템플릿 써 봤는데 깔끔하다. 프리미엄 고민 중…', NULL, '2026-11-30 09:30:00', 'post-10', 34, 4, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-10'), '/mock/photos/p3.svg', 0);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-10'), '/mock/photos/p9.svg', 1);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-10'), '/mock/photos/p10.svg', 2);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-10'), '/mock/photos/p12.svg', 3);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'pixelbear'), '작업 과정 영상. 한 장 그리는 데 3시간 걸렸어요.', NULL, '2026-11-30 20:10:00', 'post-9', 150, 22, '/mock/photos/p6.svg', '1:15');
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'minji'), '짧게 쓰는 게 좋아서 여기 정착함.', NULL, '2026-12-01 10:00:00', 'post-8', 19, 1, NULL, NULL);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'jiho'), '무료 서브도메인으로 게임 올렸는데 친구들이 링크로 바로 해 보더라. 호스팅 걱정 없는 게 제일 좋음.', NULL, '2026-12-01 21:45:00', 'post-7', 64, 9, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-7'), '/mock/photos/p12.svg', 0);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'haneul'), '처음으로 AI랑 같이 그림 그려 봤다. 생각보다 재밌음!', NULL, '2026-12-02 12:30:00', 'post-6', 21, 2, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-6'), '/mock/photos/p2.svg', 0);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-6'), '/mock/photos/p5.svg', 1);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-6'), '/mock/photos/p11.svg', 2);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'doyun'), '곰돌이 카페 테마 무료로 풀었어요. 받아 가세요 ☕', NULL, '2026-12-02 15:05:00', 'post-5', 73, 18, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-5'), '/mock/photos/p9.svg', 0);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'sora'), '오늘 노을 색 그대로 테마 만들고 싶다. 주황이랑 보라 사이 어딘가.', NULL, '2026-12-02 18:20:00', 'post-4', 56, 5, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-4'), '/mock/photos/p7.svg', 0);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-4'), '/mock/photos/p10.svg', 1);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'pixelbear'), '이번 달 픽셀 아트 16장 한 번에 올립니다. 갤러리 사이트에도 정리해 뒀어요.', NULL, '2026-12-03 07:10:00', 'post-3', 342, 56, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p1.svg', 0);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p2.svg', 1);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p3.svg', 2);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p4.svg', 3);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p5.svg', 4);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p6.svg', 5);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p7.svg', 6);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p8.svg', 7);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p9.svg', 8);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p10.svg', 9);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p11.svg', 10);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p12.svg', 11);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p1.svg', 12);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p3.svg', 13);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p5.svg', 14);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), '/mock/photos/p7.svg', 15);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'jiho'), 'AI한테 ''점프하는 고양이 게임'' 만들어 달라고 했더니 진짜 나옴. 오늘 밤엔 점수판 붙여 볼 예정.', NULL, '2026-12-03 07:55:00', 'post-2', 87, 31, '/mock/photos/p8.svg', '0:42');
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'doyun'), '이거 진짜 AI로 만든 거래요. 저도 주말에 하나 만들어 봐야지 🎮', 'post-2', '2026-12-03 08:10:00', 'post-11', 15, 2, NULL, NULL);
INSERT INTO posts (member_id, text, quote_of, created_at, example_key, seed_like_count, seed_repost_count, video_thumbnail, video_duration) VALUES ((SELECT member_id FROM members WHERE example_key = 'minji'), '토끼 우유 테마 드디어 심사 통과했어요! 피드가 분홍색으로 바뀌는 거 너무 귀엽지 않나요 🐰', NULL, '2026-12-03 08:40:00', 'post-1', 128, 24, NULL, NULL);
INSERT INTO post_images (post_id, url, sort_order) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-1'), '/mock/photos/p4.svg', 0);

-- 예시 리포스트
INSERT INTO post_reposts (post_id, member_id, created_at) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-4'), (SELECT member_id FROM members WHERE example_key = 'doyun'), '2026-12-03 09:05:00');
INSERT INTO post_reposts (post_id, member_id, created_at) VALUES ((SELECT post_id FROM posts WHERE example_key = 'post-3'), (SELECT member_id FROM members WHERE example_key = 'sora'), '2026-12-02 19:30:00');
