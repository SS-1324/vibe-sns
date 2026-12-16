# vibe-sns API 초안 (4차)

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
| INTERNAL_ERROR | 500 | 서버 오류 (내부 사정은 응답에 넣지 않음) |

화면 쪽 오류 (`src/api/http.js`가 만듦): `NETWORK_ERROR`(서버 꺼짐 · 연결 실패), `TIMEOUT`(10초 안에 응답 없음)

## 상태 확인

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/health` | 공개 | `{ status: "ok", time }`. DB 연결까지 확인 |

## 회원가입 (T36)

| 방식 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| POST | `/auth/signup` | 공개 | 본문 `{ handle, name, password }` → 201 `{ id, handle, name, bio, avatar }` |
| GET | `/auth/handle-available?handle=` | 공개 | `{ available, message }` (형식이 틀려도 오류 대신 `available: false` + 이유) |

- `id`는 바뀌지 않는 내부 번호에 `m-`를 붙인 문자열 (예: `m-3`). 화면의 예시 사용자 id와 겹치지 않는다.
- 규칙 (화면 `src/api/account.js`와 같음): 아이디 `^[a-z][a-z0-9-]{2,19}$`, 하이픈으로 끝나거나 연속 불가 / 이름 1~30자 / 비밀번호 8~64자, 영문·숫자 포함
- 예약 아이디(서비스 이름 · 화면의 예시 사용자 아이디)는 가입할 수 없다.
- 오류: `INVALID_INPUT`(400, `fieldErrors.handle·name·password`), `HANDLE_TAKEN`(409, `fieldErrors.handle`). 동시에 같은 아이디로 가입해도 DB 고유 제약이 막는다.
- 비밀번호는 BCrypt 해시로만 저장한다. 응답에 넣지 않는다.
