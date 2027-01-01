import { defineConfig, devices } from '@playwright/test'

// 화면 자동 테스트 (T68). 실행: pnpm test:e2e
// 개발 서버(8080 · 5173)와 겹치지 않는 포트에 테스트용 서버를 따로 켜고, 끝나면 끈다.
// DB는 메모리 H2라서 mysns나 backend/data를 건드리지 않고, 서버가 꺼지면 사라진다.
const API_PORT = 18080
const WEB_PORT = 15173
const gradlew = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 3,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 375, height: 812 },
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `${gradlew} bootRun`,
      cwd: './backend',
      url: `http://localhost:${API_PORT}/api/v1/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        PORT: String(API_PORT),
        // 환경변수가 application-local.properties보다 우선한다. DB 주소를 여기서 못 박는다
        SPRING_DATASOURCE_URL:
          'jdbc:h2:mem:vibe-e2e;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE;DB_CLOSE_DELAY=-1',
        SPRING_DATASOURCE_USERNAME: 'sa',
        UPLOAD_DIR: 'build/e2e-uploads',
      },
    },
    {
      command: `pnpm exec vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
      env: { API_TARGET: `http://localhost:${API_PORT}` },
    },
  ],
})
