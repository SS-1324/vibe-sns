# vibe-sns

[![CI](https://github.com/SS-1324/vibe-sns/actions/workflows/ci.yml/badge.svg)](https://github.com/SS-1324/vibe-sns/actions/workflows/ci.yml)

짧은 글 SNS에 웹페이지 빌더와 테마 마켓을 합친 **발표용 프로토타입**입니다. 결제는 실제로 동작하지 않는 예시입니다. 만든 사이트는 `/w/아이디`로 열립니다 (아직 인터넷에 배포하지 않아 서버를 켠 PC에서만).

- **화면:** Vite · React(JavaScript) · react-router-dom · zustand · styled-components
- **서버:** Spring Boot · MyBatis · Flyway · MySQL 8.0 (설정이 없으면 H2 파일 DB)

## 실행

필요한 것: Node.js, pnpm, JDK 17 이상. MySQL 연결 방법은 [시연준비.md](docs/시연준비.md)에 있습니다.

```powershell
# 서버 (http://localhost:8080)
cd backend
.\gradlew.bat bootRun
```

```powershell
# 화면 (http://localhost:5173)
pnpm install
pnpm dev
```

## 점검

| 명령 | 하는 일 |
|---|---|
| `pnpm lint` · `pnpm build` | 화면 코드 검사 · 빌드 |
| `.\gradlew.bat test` (`backend`에서) | 서버 테스트 |
| `pnpm test:e2e` | 실제 브라우저로 핵심 흐름 3개, 고친 버그 · 글 삭제 9개, 개인 웹페이지 4개 확인. 처음 한 번은 `pnpm exec playwright install chromium`이 필요합니다 |

`pnpm test:e2e`는 테스트용 서버와 메모리 DB를 따로 켰다가 끄므로, 켜 둔 개발 서버나 MySQL 데이터를 건드리지 않습니다. GitHub에 푸시하면 위 점검이 모두 자동으로 돌고, 서버 테스트는 H2와 MySQL 8.0에서 한 번씩 돕니다.

## 문서

- [PRD](docs/prd/PRD.md) · [구현계획](docs/prd/구현계획.md) · [진행 리포트](docs/진행리포트.md)
- [ERD](docs/erd.md) · [API](docs/api-draft.md) · [시연 준비](docs/시연준비.md)
