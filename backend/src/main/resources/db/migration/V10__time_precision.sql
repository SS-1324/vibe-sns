-- 글 · 좋아요 · 리포스트 시각을 초보다 정밀하게 (T59).
-- MySQL의 TIMESTAMP는 초까지만 저장한다 (H2는 마이크로초까지). 피드는 이 시각 순서로 보여 주므로 나머지 표와 같이 (6)으로 맞춘다.
ALTER TABLE posts MODIFY COLUMN created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);
ALTER TABLE post_likes MODIFY COLUMN created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);
ALTER TABLE post_reposts MODIFY COLUMN created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6);
