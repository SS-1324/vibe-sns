import react from '@vitejs/plugin-react'
import process from 'node:process'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 개발 중에는 /api 요청을 백엔드(Spring Boot, 8080)로 넘긴다. 화면과 같은 출처처럼 보여서 쿠키가 그대로 오간다.
    proxy: {
      '/api': process.env.API_TARGET ?? 'http://localhost:8080', // 화면 자동 테스트는 다른 포트를 쓴다
    },
    // 백엔드 폴더(빌드 결과·DB 파일·업로드)가 바뀌어도 화면을 새로고침하지 않는다
    watch: {
      ignored: ['**/backend/**'],
    },
  },
})
