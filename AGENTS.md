# AGENTS.md — vibe-sns 작업 계약

## 목적
- 바이브코더용 짧은 글 SNS의 **발표용 프로토타입**. 셀링 포인트: 웹페이지 빌더, 테마 마켓.
- 프론트엔드만 만든다. 데이터는 mock. **만들지 않는 것:** 서버, DB, 실제 로그인·결제·업로드·도메인 연결.

## 해야 할 것
- 패키지 매니저는 **pnpm**만 쓴다 (npm·yarn 금지).
- 스택: Vite + React(JavaScript) · react-router-dom · zustand(+persist) · styled-components.
- 폴더: `src/{mocks, api, store, themes, pages, components, layouts}`.
- 데이터는 `src/mocks/*.json`에 두고, 화면은 `src/api/*.js`의 async 함수로만 가져온다 (화면에서 json 직접 import 금지).
- 색·폰트·간격은 theme 토큰으로 쓴다. 화면 코드에 색 값을 직접 쓰지 않는다.
- 모바일(375~430px) 기준으로 먼저 다듬고, 1024px 이상에서도 깨지지 않게 한다.
- 한 번에 태스크 하나. diff가 한 화면에 들어올 크기로 나눈다.

## 하지 말 것
- TypeScript, Tailwind, UI 라이브러리, Redux, axios, Next.js 도입 금지. **새 패키지는 사람 승인 후에만.**
- 테마에 스크립트·HTML을 넣지 않는다. 테마는 디자인 값(JSON)과 이미지만. 레이아웃은 테마로 바꾸지 않는다.
- PRD에 없는 수치·문구·기능을 지어내지 않는다. 미정이면 멈추고 묻는다.
- 린트 규칙을 끄거나 `eslint-disable`로 에러를 숨기지 않는다.
- 커밋·push는 **프로토타입 단계에서만** 에이전트가 한다: 태스크의 완료 조건을 확인한 뒤 태스크당 커밋 1개, 그리고 push. 그 밖의 단계에서는 사람이 한다.

## 완료 조건
- `pnpm lint` 에러 0개, `pnpm build` 성공.
- 보고에는 실제 실행한 명령과 출력을 붙인다. "완료했습니다"는 증거가 아니다.

## 상세 문서 (필요할 때만 읽기)
- `docs/prd/기획서.md`: 왜·누구에게·어떤 모습으로
- `docs/prd/PRD.md`: 화면 목록(S1~S16), mock 데이터, 완료 기준, 데모 시나리오
