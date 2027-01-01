# vibe-sns ERD

> 2027-01-01 · DB `mysns` (MySQL 8.0) · Flyway V1~V12 기준 · 테이블 17개, 외래 키 29개
> 테이블은 `backend/src/main/resources/db/migration`의 SQL로만 바꾼다. 구조를 바꾸면 이 문서도 같이 고친다.

```mermaid
erDiagram
  sites |o--o{ members : "대표 사이트"
  themes |o--o{ members : "적용 중"
  members ||--o{ refresh_tokens : "로그인 유지"
  members ||--o{ posts : "작성"
  posts ||--o{ post_images : "사진"
  posts ||--o{ post_likes : "좋아요 받음"
  members ||--o{ post_likes : "좋아요 누름"
  members ||--o{ post_reposts : "리포스트 함"
  posts ||--o{ post_reposts : "리포스트 됨"
  members ||--o{ follows : "팔로우 함"
  members ||--o{ follows : "팔로우 받음"
  members ||--o{ notifications : "알림 일으킴"
  posts |o--o{ notifications : "대상 글"
  members ||--o{ notifications : "알림 받음"
  members ||--o{ notification_mutes : "알림 끔"
  members ||--o{ dm_conversations : "대화 참여(b)"
  members ||--o{ dm_conversations : "대화 참여(a)"
  members ||--o{ dm_messages : "보냄"
  posts |o--o{ dm_messages : "공유한 글"
  dm_conversations ||--o{ dm_messages : "메시지"
  members |o--o{ themes : "제작"
  themes ||--o{ owned_themes : "받은 테마"
  members ||--o{ owned_themes : "보관"
  members ||--o{ payments : "가짜 결제"
  templates ||--o{ sites : "사용한 템플릿"
  members ||--o{ sites : "소유"
  themes |o--o{ sites : "작성 중인 페이지 색"
  themes |o--o{ sites : "공개된 페이지 색"
  sites ||--o{ site_images : "올린 사진"
  members {
    bigint member_id PK
    varchar(20) handle UK "NULL 가능"
    varchar(100) password_hash
    varchar(30) name
    varchar(160) bio "NULL 가능"
    varchar(255) avatar_url "NULL 가능"
    varchar(20) status
    int failed_login_count
    timestamp locked_until "NULL 가능"
    timestamp created_at
    timestamp updated_at "NULL 가능"
    timestamp withdrawn_at "NULL 가능"
    varchar(20) example_key UK "NULL 가능"
    varchar(10) plan
    varchar(40) applied_theme_id FK "NULL 가능"
    bigint main_site_id FK "NULL 가능"
  }
  refresh_tokens {
    bigint refresh_token_id PK
    bigint member_id FK
    char(64) token_hash UK
    timestamp expires_at
    timestamp created_at
  }
  posts {
    bigint post_id PK
    bigint member_id FK
    varchar(200) text
    varchar(40) quote_of "NULL 가능"
    timestamp created_at
    varchar(20) example_key UK "NULL 가능"
    int seed_like_count
    int seed_repost_count
    varchar(255) video_thumbnail "NULL 가능"
    varchar(10) video_duration "NULL 가능"
  }
  post_images {
    bigint post_image_id PK
    bigint post_id FK
    varchar(255) url
    int sort_order
  }
  post_likes {
    bigint post_id PK, FK
    bigint member_id PK, FK
    timestamp created_at
  }
  post_reposts {
    bigint post_id PK, FK
    bigint member_id PK, FK
    timestamp created_at
  }
  follows {
    bigint follower_id PK, FK
    bigint followee_id PK, FK
    timestamp created_at
  }
  notifications {
    bigint notification_id PK
    bigint recipient_id FK
    bigint actor_id FK
    varchar(20) type
    bigint post_id FK "NULL 가능"
    timestamp created_at
    timestamp read_at "NULL 가능"
  }
  notification_mutes {
    bigint member_id PK, FK
    varchar(20) type PK
  }
  dm_conversations {
    bigint conversation_id PK
    bigint member_a FK
    bigint member_b FK
    bigint read_a
    bigint read_b
    timestamp created_at
  }
  dm_messages {
    bigint message_id PK
    bigint conversation_id FK
    bigint sender_id FK
    varchar(10) kind
    varchar(500) content "NULL 가능"
    bigint post_id FK "NULL 가능"
    timestamp created_at
  }
  themes {
    varchar(40) theme_id PK
    varchar(60) name
    bigint creator_id FK "NULL 가능"
    boolean official
    int price
    int seed_sales
    varchar(10) status
    varchar(300) description "NULL 가능"
    text design_json
    date created_at
    varchar(200) reject_reason "NULL 가능"
  }
  owned_themes {
    bigint member_id PK, FK
    varchar(40) theme_id PK, FK
    timestamp acquired_at
  }
  payments {
    bigint payment_id PK
    bigint member_id FK
    varchar(10) item_type
    varchar(40) item_id
    int amount
    varchar(10) method
    timestamp created_at
  }
  templates {
    varchar(40) template_id PK
    varchar(60) name
    varchar(20) kind
    varchar(200) thumbnail
    varchar(10) tier
    varchar(300) description "NULL 가능"
    int sort_order
  }
  sites {
    bigint site_id PK
    bigint owner_id FK
    int slot
    varchar(40) template_id FK
    varchar(40) title
    varchar(100) description
    varchar(200) cover_image "NULL 가능"
    boolean published
    varchar(40) example_key UK "NULL 가능"
    timestamp created_at
    timestamp updated_at
    text blocks "NULL 가능"
    varchar(40) theme_id FK "NULL 가능"
    varchar(40) live_title "NULL 가능"
    varchar(100) live_description "NULL 가능"
    varchar(200) live_cover_image "NULL 가능"
    text live_blocks "NULL 가능"
    varchar(40) live_theme_id FK "NULL 가능"
  }
  site_images {
    bigint image_id PK
    bigint site_id FK
    varchar(200) url UK
    timestamp created_at
  }
```

Flyway가 적용 기록을 남기는 `flyway_schema_history`는 그림에서 뺐다.

## 테이블 설명

| 테이블 | 담는 것 | 알아 둘 점 |
|---|---|---|
| `members` | 회원 | `password_hash`에는 BCrypt 결과만 저장한다. 비밀번호 원문은 어디에도 없다. `status`: ACTIVE · WITHDRAWN · EXAMPLE(아직 비밀번호가 없어 로그인할 수 없는 예시 회원). 탈퇴하면 `handle`을 비운다 |
| `refresh_tokens` | 로그인 유지 토큰 | 원문은 쿠키로만 주고 SHA-256 해시만 저장한다 |
| `posts` | 글 | `quote_of`는 인용한 글의 화면 id(`p-12` · `post-2`)라서 외래 키가 아니다. `seed_*_count`는 예시 숫자 |
| `post_images` | 글 사진 | 이미지 파일이 아니라 **주소**만 저장한다. (글, 순서)는 겹칠 수 없다 |
| `post_likes` · `post_reposts` | 좋아요 · 리포스트 | (글, 회원)이 기본 키라 한 사람이 한 번만 |
| `follows` | 팔로우 | 자기 자신은 팔로우할 수 없다 |
| `notifications` · `notification_mutes` | 알림 · 꺼 둔 알림 종류 | 종류: like · repost · quote · follow |
| `dm_conversations` | 1:1 대화 | `member_a` < `member_b`로 저장해 같은 짝이 두 번 생기지 않는다. `read_a` · `read_b`는 각자 읽은 마지막 메시지 번호 |
| `dm_messages` | DM 메시지 | 종류: text · photo · post(공유한 글) |
| `themes` · `owned_themes` | 테마 · 받은 테마 | 디자인은 JSON 글자. 내보낼 때 서버가 검사한다 |
| `payments` | 가짜 결제 기록 | 카드 정보는 받지도 저장하지도 않는다 |
| `templates` · `sites` | 사이트 템플릿 · 회원 사이트 | 주소는 저장하지 않고 몇 번째 사이트인지(`slot`)만 둔다. `blocks`는 페이지 내용(JSON 글자). `live_*`는 "공개하기"를 누른 순간의 복사본이고 방문자에게는 이것만 보인다 |
| `site_images` | 사이트에 올린 사진 | 주소만 저장한다. 쓰지 않는 사진은 파일과 함께 지운다 |

`example_key`(members · posts · sites)는 예시 데이터의 이름표(`haneul`, `post-1`)다. 직접 가입하거나 쓴 데이터는 NULL이다.

## 이미지는 어디에 있나

| 종류 | 파일 위치 | DB에 저장되는 주소 |
|---|---|---|
| 예시 이미지 | `public/mock/` (저장소에 있음) | `/mock/photos/p1.svg` |
| 회원이 올린 사진 | `backend/uploads/` (저장소에 없음) | `/api/v1/images/post/무작위이름.jpg` |

DB만 옮기면 회원이 올린 사진은 보이지 않는다. `backend/uploads` 폴더도 함께 옮겨야 한다.
