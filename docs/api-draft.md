# vibe-sns API 초안 (4차 · 5차)

> 주소 앞부분은 모두 `/api/v1`. 개발 중에는 화면(Vite, 5173)이 `/api` 요청을 백엔드(8080)로 넘긴다.
> 서버 실행: `backend` 폴더에서 `.\gradlew.bat bootRun` — DB 환경변수가 없으면 개발용 H2 파일 DB(`backend/data/`)를 쓴다.

## 공통 응답

```json
{ "success": true, "data": { } }
{ "success": false, "error": { "code": "HANDLE_TAKEN", "message": "화면에 보여 줄 문구", "fieldErrors": { "handle": "..." } } }
```

| 오류 코드 | HTTP | 뜻 |
|---|---|---|
| INVALID_INPUT | 400 | 입력 형식이 틀림 (`fieldErrors`에 항목별 문구) |
| AUTH_REQUIRED | 401 | 로그인이 필요함 |
| FORBIDDEN | 403 | 권한 없음 |
| NOT_FOUND | 404 | 없는 주소 · 없는 항목 |
| METHOD_NOT_ALLOWED | 405 | 지원하지 않는 요청 방식 |
| UNSUPPORTED_TYPE | 415 | 지원하지 않는 형식(Content-Type)의 요청 |
| INTERNAL_ERROR | 500 | 서버 오류 (내부 사정은 응답에 넣지 않음) |

화면 쪽 오류 (`src/api/http.js`가 만듦): `NETWORK_ERROR`(서버 꺼짐 · 연결 실패), `TIMEOUT`(10초 안에 응답 없음)

## 상태 확인

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/health` | 공개 | `{ status: "ok", time }`. DB 연결까지 확인 |

## 회원가입 (T36)

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| POST | `/auth/signup` | 공개 | 본문 `{ handle, name, password, agreeTerms }` → 201 `{ id, handle, name, bio, avatar }`. `agreeTerms`가 true가 아니면 `INVALID_INPUT`(`fieldErrors.agreeTerms` "약관에 동의해 주세요."). 화면은 가입 직후 같은 아이디 · 비밀번호로 `/auth/login`을 불러 바로 로그인한다 |
| GET | `/auth/handle-available?handle=` | 공개 | `{ available, message }` (형식이 틀려도 오류 대신 `available: false` + 이유) |

- `id`는 바뀌지 않는 내부 번호에 `m-`를 붙인 문자열 (예: `m-3`). 화면의 예시 사용자 id와 겹치지 않는다.
- 규칙 (화면 `src/api/account.js`와 같음): 아이디 `^[a-z][a-z0-9-]{2,19}$`, 하이픈으로 끝나거나 연속 불가 / 이름 1~30자 / 비밀번호 8~64자, 영문·숫자 포함 `-숫자`로 끝나는 아이디는 쓸 수 없고(다른 회원의 두 번째 사이트 주소와 겹침), 비밀번호는 72바이트까지(한글은 한 글자 3바이트) (T53)
- 예약 아이디(서비스 이름 · 화면의 예시 사용자 아이디)는 가입할 수 없다.
- 오류: `INVALID_INPUT`(400, `fieldErrors.handle·name·password`), `HANDLE_TAKEN`(409, `fieldErrors.handle`). 동시에 같은 아이디로 가입해도 DB 고유 제약이 막는다.
- 비밀번호는 BCrypt 해시로만 저장한다. 응답에 넣지 않는다.

## 로그인 · 토큰 · 로그아웃 (T37)

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| POST | `/auth/login` | 공개 | 본문 `{ handle, password }` → `{ accessToken, member }` + `Set-Cookie: vibe_rt` |
| POST | `/auth/refresh` | 쿠키 | 쿠키가 있으면 새 `{ accessToken, member }` + 새 쿠키. 쿠키가 없으면 200 + `data` 없음. 틀렸거나 이미 쓴 쿠키면 `REFRESH_INVALID`(401) — 다른 탭이 새로 받은 쿠키를 지우지 않도록 쿠키는 그대로 둔다 (T52) |
| POST | `/auth/logout` | 쿠키 | 그 refresh token을 지우고 쿠키를 지운다 |
| GET | `/members/me` | 필요 | 내 정보 `{ id, handle, name, bio, avatar }` |

- 로그인이 필요한 요청은 `Authorization: Bearer {accessToken}` 헤더를 붙인다.
- **access token**: JWT, 30분, 내용은 회원 번호(sub)와 발급 · 만료 시각만. 화면은 메모리에만 둔다.
- **refresh token**: 무작위 32바이트, 14일. 쿠키 `vibe_rt` — `HttpOnly; SameSite=Strict; Path=/api/v1/auth` (배포 땐 `Secure`). DB에는 SHA-256 해시만 저장. 재발급할 때마다 지우고 새로 만든다 → 한 번 쓴 토큰은 `REFRESH_INVALID`.
- 로그인 실패: 아이디가 없든 비밀번호가 틀리든 같은 `LOGIN_FAILED`(401). 없는 아이디도 가짜 해시와 비교해 응답 시간을 맞춘다.
- 5번 연속으로 틀리면 15분 동안 `ACCOUNT_LOCKED`(423). 성공하면 횟수를 0으로.
- 서명 키: 환경변수 `JWT_SECRET`(Base64, 32바이트 이상). 없으면 개발용 임시 키를 만든다(서버를 다시 켜면 다시 로그인). 배포 땐 `JWT_REQUIRE_SECRET=true`로 키가 없으면 서버가 뜨지 않게 한다.

| 오류 코드 | HTTP | 화면 처리 |
|---|---|---|
| TOKEN_EXPIRED | 401 | `http.js`가 한 번 재발급한 뒤 원래 요청을 다시 보낸다 (동시에 여러 요청이 만료돼도 재발급은 한 번). 탭이 여러 개면 한 탭씩 차례로. 공개 조회도 만료된 토큰이 붙어 오면 이 오류로 답한다 (T52) |
| TOKEN_INVALID | 401 | 만료와 같이 재발급 후 다시 보낸다 (서버가 다시 켜지며 서명 키가 바뀐 경우). 재발급도 실패하면 로그인 화면으로 |
| AUTH_REQUIRED | 401 | 로그인 화면으로 |
| REFRESH_INVALID | 401 | 로그인 정보를 지우고 로그인 화면으로 |
| LOGIN_FAILED | 401 | 안내 문구 |
| ACCOUNT_LOCKED | 423 | 안내 문구 |

## 마이페이지 (T38)

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| PATCH | `/members/me` | 필요 | 본문 `{ name, bio }` → 바뀐 내 정보. 이름 1~30자, 소개 160자까지 (빈 소개는 지움) |
| PATCH | `/members/me/handle` | 필요 | 본문 `{ handle }` → 바뀐 내 정보. `id`는 그대로 |
| PATCH | `/members/me/password` | 필요 | 본문 `{ currentPassword, newPassword }` → 새 `{ accessToken, member }` + 새 쿠키 |
| POST | `/members/me/withdraw` | 필요 | 본문 `{ password }`. 탈퇴 후 쿠키를 지운다 |
| GET | `/members` | 공개 | 회원 목록 (예시 회원 포함, 먼저 가입한 200명) (T43) |
| GET | `/members?q=검색어` | 공개 | 이름 · 아이디 · 소개로 찾기 (최대 50명, 검색어 50자까지). 사람 검색 · DM 받을 사람 찾기에 쓴다 (T55) |
| GET | `/members/{id}` | 공개 | 다른 사람 프로필 (`id`는 `m-12` 또는 예시 회원 이름표 `haneul`). 탈퇴한 회원 · 없는 회원은 404 |

- 아이디 변경 오류: `INVALID_INPUT` · `HANDLE_TAKEN`(409) · `SAME_HANDLE`(400), 모두 `fieldErrors.handle`
- 비밀번호 변경: 지금 비밀번호가 틀리면 `WRONG_PASSWORD`(400, `fieldErrors.currentPassword`). 틀린 횟수는 로그인 실패와 함께 세어 5번이면 `ACCOUNT_LOCKED`. 새 비밀번호가 같으면 `SAME_PASSWORD`. 성공하면 **이 회원의 모든 refresh token을 지우고** 지금 기기에만 새 토큰을 준다 (다른 기기는 다음 재발급 때 로그아웃).
- 탈퇴: 비밀번호를 한 번 더 확인한다 (`WRONG_PASSWORD`, `fieldErrors.password`). 상태를 `WITHDRAWN`으로 바꾸고, 아이디는 비워 다른 사람이 쓸 수 있게 하고, 이름 · 소개 · 사진을 지우고, 모든 refresh token을 지운다. 남은 access token도 토큰 필터가 막는다. 틀린 횟수는 로그인 실패와 함께 세어 5번이면 `ACCOUNT_LOCKED`. 글은 숨긴 채 남기고 올린 글 사진은 기록과 파일을 지운다 (T54)

## 이미지 · 프로필 이미지 (T39)

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| PUT | `/members/me/profile-image` | 필요 | multipart 항목 `image` → 바뀐 내 정보 (`avatar`에 새 주소) |
| DELETE | `/members/me/profile-image` | 필요 | 프로필 이미지 지우기 → 바뀐 내 정보 |
| GET | `/images/{종류}/{파일}` | 공개 | 저장한 이미지. 종류는 `profile` · `post`. 30일 캐시, `X-Content-Type-Options: nosniff` |

**이미지 검사 순서** (`common/image/ImageCleaner`, 모든 이미지 공통)
1. 용량: 프로필 5MB, 게시글 사진 10MB (서버 전체 한도: 한 장 10MB, 한 요청 60MB)
2. 형식: 파일 이름 · 확장자 · Content-Type이 아니라 **파일 앞부분(시그니처)**으로 JPG · PNG 판별
3. 크기: 그림을 펼치기 전에 가로 · 세로만 먼저 읽어 4096px 이하인지 (압축 폭탄 방지)
4. 열기: 실제로 열리는 그림인지
5. 새로 저장: JPG는 회전 표시(EXIF Orientation)대로 바로 세운 뒤(T51), 픽셀만 새 파일로 인코딩 → EXIF(촬영 위치 · 기기 정보) 같은 부가 정보가 남지 않는다. 프로필은 긴 변을 1024px로 줄인다.

- 실패: `INVALID_IMAGE`(400, `fieldErrors.image`에 이유) — "JPG · PNG 사진만…", "사진은 5MB까지…", "가로 · 세로 4096px 이하…", "사진을 열 수 없어요…"
- 저장: `UPLOAD_DIR`(기본 `backend/uploads`, git 제외) 아래 종류별 폴더, 무작위(UUID) 파일 이름. 주소를 파일로 바꿀 때 우리 폴더 안인지 확인한다.
- 바꾸기 · 지우기 · 탈퇴: DB 저장이 끝난 **뒤에** 옛 파일을 지운다. DB 저장이 실패하면 새 파일을 지운다.

## 글 · 피드 · 좋아요 · 리포스트 (T40)

글 `id`는 `p-12` 모양, 회원 `id`는 `m-3` 모양. **예시 회원 · 예시 글**(T43, Flyway V3)은 화면이 쓰던 이름표를 그대로 id로 쓴다 (`haneul`, `post-1`). 주소 · 인용 · 피드 어디서나 두 모양을 모두 받는다.

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| POST | `/posts` | 필요 | multipart: `text`(선택, 200자), `quoteOf`(선택), `images`(0~10장) → 201 + 새 글 |
| GET | `/posts/feed?cursor=&size=&author=&following=` | 공개 | 글과 리포스트를 최신순으로 섞은 한 쪽 (기본 20칸, 최대 50). `author=m-3`이면 그 사람 것만. `following=true`면 나 + 내가 팔로우한 사람 것만 (로그인 필요, 없으면 401) |
| GET | `/posts/{id}` | 공개 | 글 하나. 없거나 탈퇴한 회원의 글이면 404 |
| GET | `/posts/search?q=` | 공개 | 글자에 검색어가 들어 있는 글, 최근 50개까지 (대소문자 무시, `%` · `_`는 글자 그대로). 빈 검색어는 빈 목록, 50자 초과는 `INVALID_INPUT`(`fieldErrors.q`) (T43) |
| DELETE | `/posts/{id}` | 필요 | 내 글 완전히 지우기 (T74). 사진 파일 · 좋아요 · 리포스트 · 그 글의 알림도 지운다. 남의 글 403, 없는 글 404. 인용한 글과 DM 메시지는 남는다 |
| PUT · DELETE | `/posts/{id}/like` | 필요 | 좋아요 누르기 · 취소 → `{ count, active }` |
| PUT · DELETE | `/posts/{id}/repost` | 필요 | 리포스트 · 취소 → `{ count, active }` |

**글 모양** (화면의 mock 글과 같은 이름)
```json
{ "id": "p-1", "authorId": "m-1", "author": { "id": "m-1", "handle": "…", "name": "…", "bio": null, "avatar": null },
  "text": "…", "photos": ["/api/v1/images/post/….png"], "video": null, "quoteOf": "post-2",
  "likes": 2, "reposts": 1, "likedByMe": true, "repostedByMe": false, "createdAt": "2026-12-16T10:20:28+09:00" }
```
- `likedByMe` · `repostedByMe`는 로그인한 사람 기준 (로그인하지 않았으면 false)
- `video`: 예시 글만 `{ thumbnail, duration }` (예시 영상). 새 글은 영상을 올릴 수 없어 항상 `null`
- 예시 글의 `likes` · `reposts`는 예시 숫자 + 실제로 누른 수 (예: post-1은 128에서 시작)

**글 쓰기 규칙**
- 글 · 사진 · 인용 중 하나는 있어야 한다 → 없으면 `INVALID_INPUT`, `fieldErrors.text` "글이나 사진을 넣어 주세요."
- 글 200자 초과 → `fieldErrors.text`, 사진 11장 이상 → `fieldErrors.images`
- 사진은 위 "이미지 검사 순서"를 모두 거친다 (게시글은 크기를 줄이지 않고 다시 저장만). **모든 사진을 먼저 검사한 뒤** 저장하므로 한 장이라도 틀리면 아무것도 저장되지 않는다.
- `quoteOf`: 있는 글의 id (`p-숫자` 또는 예시 글 `post-숫자`). 없으면 `fieldErrors.quoteOf` "인용할 글을 찾을 수 없어요."

**예시 회원 (T43)**: 상태 `EXAMPLE`. 목록 · 프로필 · 글에는 보이지만 기본으로는 로그인할 수 없다 (어떤 비밀번호든 `LOGIN_FAILED`). 서버에 `SEED_PASSWORD`를 적으면 상태가 `ACTIVE`로 바뀌어 로그인할 수 있다 (T62). 아이디 6개(`haneul` 등)는 예시 회원이 쓰고 있어 가입 · 아이디 변경에 쓸 수 없다.

**피드 응답**
```json
{ "items": [{ "kind": "REPOST", "postId": "p-1", "actorId": "m-97", "at": "…" }, { "kind": "POST", … }],
  "posts": [ /* items가 가리키는 글 */ ], "members": [ /* 리포스트한 사람 */ ], "nextCursor": "…" }
```
- `postCount`: `author`를 준 첫 쪽에만 — 그 사람이 쓴 전체 글 수 (리포스트 제외).
- 정렬: 시각 → 종류 → 글 번호 → 회원 번호 (모두 최신 먼저). 커서는 마지막 칸의 이 네 값을 묶은 값이라, 같은 시각이 여러 개여도 빠지거나 겹치지 않는다. 화면은 내용을 몰라도 된다.
- `nextCursor`가 없으면 마지막 쪽. 잘못된 커서는 `INVALID_INPUT`(400).
- 탈퇴한 회원의 글 · 리포스트는 빠진다.

**좋아요 · 리포스트**
- 기본 키 (글, 회원)로 한 사람이 한 번만 저장된다. 이미 누른 상태에서 다시 PUT해도 숫자는 그대로 (멱등).
- 없는 글 → 404, 로그인 안 함 → 401

## 팔로우 (T44)

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/follows` | 공개 | 보이는 회원끼리의 팔로우 전체 `[{ from, to }]` (오래된 것부터, 최대 5000개). id는 `m-12` 또는 예시 이름표 |
| PUT | `/follows/{id}` | 필요 | 팔로우 → `{ following: true, followers }`. 이미 팔로우 중이어도 한 번만 센다 |
| DELETE | `/follows/{id}` | 필요 | 팔로우 취소 → `{ following: false, followers }` |

- 자기 자신: `SELF_FOLLOW`(400, `fieldErrors.userId`). 없거나 탈퇴한 회원: 404
- 탈퇴하면 그 회원이 하거나 받은 팔로우를 모두 지운다

## 알림 (T45)

모두 로그인 필요. 내가 받은 알림만 보인다.

| 방식 | 주소 | 설명 |
|---|---|---|
| GET | `/notifications` | 최근 50개, 최신순. 꺼 둔 종류와 탈퇴한 회원이 만든 알림은 빠진다 |
| GET | `/notifications/unread-count` | `{ count }` (꺼 둔 종류 제외). 화면은 30초마다 부른다 |
| POST | `/notifications/read-all` | 모두 읽음 → `{ count: 0 }` |
| GET | `/notifications/settings` | `{ muted: ["like", …] }` 꺼 둔 종류 |
| PUT | `/notifications/settings` | 본문 `{ muted: [...] }`로 통째로 바꾼다. 알 수 없는 종류가 있으면 `INVALID_INPUT`(`fieldErrors.muted`) |

**알림 모양**
```json
{ "id": "n-3", "type": "like", "actorId": "m-7", "target": { "type": "post", "id": "p-12" },
  "createdAt": "2026-12-16T17:20:00+09:00", "read": false }
```
- `type`: `like` · `repost` · `quote` · `follow`. 끌 수 있는 종류에는 데모용 `theme_sale` · `theme_review`도 있다
- `target`: 좋아요 · 리포스트는 그 글, 인용은 새로 쓴 인용 글, 팔로우는 `{ "type": "user", "id": 보낸 사람 }`
- 만들어지는 때: 다른 사람이 내 글에 좋아요 · 리포스트 · 인용하거나 나를 팔로우할 때 (자기 자신은 제외, 같은 일을 두 번 해도 하나). 취소하면 지운다

## 테마 · 템플릿 · 요금제 (T46)

결제는 가짜다. 돈은 오가지 않고, 무엇을 얼마에 어떤 방법(예시)으로 샀는지만 `payments`에 남는다. 카드 번호 같은 결제 정보는 받지도 저장하지도 않는다.

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/themes?category=&sort=` | 공개 | 마켓: 심사를 통과한 테마만. `category`: `all` · `official` · `creator` · `free` · `paid`, `sort`: `popular`(판매 수) · `newest` |
| GET | `/themes?creator={id}` | 공개 | 그 사람이 만든 테마. 심사 대기 · 반려는 본인에게만 (반려 사유 `rejectReason` 포함) |
| GET | `/themes/{id}` | 공개 | 테마 하나. 심사를 통과하지 않은 테마는 만든 사람이 아니면 404 |
| GET | `/templates`, `/templates/{id}` | 공개 | 웹사이트 템플릿 4종 (`tier`: `free` · `premium`) |
| GET | `/plans` | 공개 | 요금제 표 (`isExample: true`, 무료 사이트 1개 · 프리미엄 5개) |
| GET | `/members/me/themes` | 필요 | 내 요금제 · 받은 테마 · 적용 테마 (아래 모양) |
| POST | `/members/me/themes/{id}` | 필요 | 받기. 유료면 본문 `{ method }` 필요 (`card` · `easy` · `phone`). 이미 받았으면 그대로 |
| PUT | `/members/me/applied-theme` | 필요 | 본문 `{ themeId }`. 받은 테마만 (`THEME_NOT_OWNED` 403). `null`이면 기본 테마 |
| POST | `/members/me/plan/premium` | 필요 | 프리미엄 시작. 본문 `{ method }` |
| DELETE | `/members/me/plan/premium` | 필요 | 시연용: 무료로 되돌리기 |

**내 테마 모양** (`/members/me/...`의 응답은 모두 이 모양)
```json
{ "plan": "premium", "ownedIds": ["bunny-milk"], "appliedId": "bunny-milk", "appliedName": "토끼 우유",
  "appliedDesign": { "colors": { "point": "#FF6F91", "...": "..." }, "...": "..." } }
```
- 기본 테마면 `appliedId: "default"`, `appliedDesign: null`
- **디자인 안전 검사**: 서버는 테마 디자인을 내보낼 때마다 화면 `sanitizeDesign`과 같은 규칙으로 거른다 (색은 `#RRGGBB`, 폰트 이름은 글자 · 숫자 · 공백 · 쉼표 · 따옴표 · 하이픈, 이미지는 `/mock/…` 경로만, 아이콘 모양은 세 가지). 규칙에 맞지 않는 값은 기본 테마 값으로 바꾼다
- 판매 수 `sales` = 예시 숫자 + 실제로 받은 사람 수
- 탈퇴하면 받은 테마 · 결제 기록을 지우고 요금제를 무료로 돌린다

## 웹사이트 (T47)

주소는 저장하지 않는다. 사이트마다 "몇 번째 사이트인지(slot)"만 두고, 주인의 지금 아이디로 주소를 만든다 (1번은 `아이디`, 2번부터 `아이디-2` …). 그래서 아이디를 바꾸면 주소도 함께 바뀐다.

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/sites?owner={id}` | 공개 | 그 사람의 사이트. 공개한 것만 (본인이면 작성 중인 것도) |
| GET | `/members/me/sites` | 필요 | `{ sites: [...], mainSiteId }` (`mainSiteId`가 없으면 처음 만든 사이트가 대표) |
| POST | `/members/me/sites` | 필요 | 본문 `{ templateId }` → 만든 사이트. 제목은 "이름의 템플릿 이름", 표지는 템플릿 이미지 |
| PATCH | `/members/me/sites/{id}` | 필요 | 자동 저장. 본문 `{ title?, description?, coverImage?, blocks?, themeId? }` (빠진 칸은 그대로, `themeId: "default"`는 템플릿 기본색). 작성 중인 내용만 바뀐다 |
| POST | `/members/me/sites/{id}/publish` | 필요 | 공개 · 변경 내용 공개: 작성 중인 내용을 방문자용으로 복사. 제목이 비었거나(`fieldErrors.title`) 링크가 `https`가 아니면(`fieldErrors.blocks`) `INVALID_INPUT` |
| DELETE | `/members/me/sites/{id}/publish` | 필요 | 공개 취소. 작성 중인 내용은 남는다 |
| POST | `/members/me/sites/{id}/images` | 필요 | multipart `image` 1장 (JPG · PNG, 5MB) → `{ url }`. 긴 변 1600px로 줄여 저장, 사이트마다 20장 |
| GET | `/pages/{address}` | 공개 | 방문자가 보는 페이지. 주소는 `아이디` 또는 `아이디-번호`. 공개하지 않았으면 404 |
| PUT | `/members/me/main-site` | 필요 | 본문 `{ siteId }` (`null`이면 처음 만든 사이트) → `/members/me/sites`와 같은 모양 |
| DELETE | `/members/me/sites/{id}` | 필요 | 삭제 → `/members/me/sites`와 같은 모양. 대표 사이트였으면 대표가 풀린다 |

**사이트 모양**
```json
{ "id": "s-4", "ownerId": "m-225", "templateId": "game", "title": "점프 토끼 게임장", "description": "",
  "coverImage": "/mock/templates/game.svg", "subdomain": "rabbit-maker", "published": true, "changed": false,
  "blocks": [{ "id": "b1", "type": "heading", "text": "소개" }], "themeId": null, "themeName": null, "design": null,
  "updatedAt": "2026-12-16T16:50:36.670069+09:00" }
```
- `changed`: 공개한 뒤에 고친 내용이 있는지
- `/pages/{address}` 응답: `{ site, owner: { handle, name }, posts: [{ id, text, photos, createdAt }] }`. `posts`는 "내 SNS 글" 블록이 있을 때만 최근 3개

**블록** (모두 `id` · `type`이 있다. 목록에 없는 칸은 버린다)

| type | 칸 |
|---|---|
| `heading` · `text` | `text` (60자 · 1000자) |
| `image` | `src`, `caption` (80자) |
| `gallery` | `images` (12장까지) |
| `link` | `label` (30자), `url` (500자, 공개하려면 `https`) |
| `posts` · `divider` | 없음 |

사이트마다 블록 30개까지. HTML은 해석하지 않고 글자 그대로 보여 준다.
- 예시 사이트 id는 이름표(`site-minji`), 새 사이트는 `s-번호`
- **서버가 검사하는 것**: 무료는 사이트 1개 · 프리미엄 5개 (`SITE_LIMIT` 403), 무료 회원의 프리미엄 템플릿 (`PREMIUM_TEMPLATE` 403), 없는 템플릿 (`INVALID_INPUT`), 제목 40자(공개한 사이트는 비울 수 없음) · 소개 100자, 사진은 `/mock/…` 경로와 그 사이트에 올린 사진 주소만
- 남의 사이트를 고치거나 지우려 하면 404 (있는지도 알려 주지 않는다)
- 사이트를 지우거나 탈퇴하면 올린 사진 파일도 지운다
- 회원 응답(`/members/{id}`, `/members/me`)에 요금제 `plan`(`free` · `premium`)이 함께 온다 (프로필의 프리미엄 표시)

## DM (T48)

모두 로그인 필요. 대화는 "나와 상대" 짝으로만 찾는다 → 주소에 다른 사람의 id를 넣어도 **내 대화만** 보인다. 실시간 연결 없이 화면이 확인한다 (대화방 3초, 목록 10초, 다른 탭을 보면 멈춤).

| 방식 | 주소 | 설명 |
|---|---|---|
| GET | `/dm` | 내 대화 목록 (최근 순, 최대 100) `[{ partner, unread, last }]`. 메시지가 있는 대화만 |
| GET | `/dm/{상대 id}/messages` | 최근 50개 (오래된 순) `{ messages, hasMore }` |
| GET | `/dm/{상대 id}/messages?after=d-12` | 그 뒤의 새 메시지를 오래된 쪽부터 50개 (확인용). `hasMore`면 마지막 id로 이어서 받는다 (T55) |
| GET | `/dm/{상대 id}/messages?before=d-12` | 그보다 오래된 50개 (이전 메시지 보기) |
| POST | `/dm/{상대 id}/messages` | 보내기. 본문 `{ kind, content }` → 보낸 메시지 |
| POST | `/dm/{상대 id}/read` | 그 대화를 모두 읽음으로 |

**메시지 모양**
```json
{ "id": "d-3", "sender": "m-257", "kind": "text", "content": "지금 보고 계세요?", "time": "2026-12-16T16:58:06+09:00" }
```
- `kind`: `text`(1~500자) · `photo`(예시 이미지 `/mock/photos/p1.svg` ~ 만) · `post`(공유할 글 id, 보이지 않는 글이면 404. 나중에 그 글이 지워지면 `content`가 null)
- 안 읽은 수 = 상대가 보낸 메시지 중 내가 마지막으로 읽은 메시지보다 새 것. 내가 보내면 그때까지는 읽은 것으로 본다
- 자기 자신에게는 보낼 수 없다(`INVALID_INPUT`). 없거나 탈퇴한 회원: 404. 예시 회원에게는 보낼 수 있다(답장은 없다)
- 탈퇴하면 그 회원이 들어간 대화와 메시지를 지운다
