-- 팔로우 (T44). follower가 followee를 팔로우한다. 같은 사람을 두 번 팔로우할 수 없다(기본 키).
CREATE TABLE follows (
    follower_id BIGINT NOT NULL,
    followee_id BIGINT NOT NULL,
    created_at  TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_follows PRIMARY KEY (follower_id, followee_id),
    CONSTRAINT fk_follows_follower FOREIGN KEY (follower_id) REFERENCES members (member_id),
    CONSTRAINT fk_follows_followee FOREIGN KEY (followee_id) REFERENCES members (member_id),
    CONSTRAINT chk_follows_not_self CHECK (follower_id <> followee_id)
);

CREATE INDEX idx_follows_followee ON follows (followee_id);

-- 예시 회원끼리의 팔로우 (화면 mock follows.json과 같은 12개)
INSERT INTO follows (follower_id, followee_id, created_at)
SELECT f.member_id, t.member_id, TIMESTAMP '2026-11-01 00:00:00'
FROM members f
JOIN members t ON 1 = 1
WHERE (f.example_key, t.example_key) IN (
    ('haneul', 'minji'), ('haneul', 'sora'), ('minji', 'haneul'), ('jiho', 'haneul'),
    ('minji', 'sora'), ('minji', 'pixelbear'), ('doyun', 'minji'), ('doyun', 'jiho'),
    ('sora', 'minji'), ('sora', 'pixelbear'), ('jiho', 'pixelbear'), ('pixelbear', 'minji')
);
