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
