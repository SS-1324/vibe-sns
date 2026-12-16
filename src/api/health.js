import { request } from './http.js'

// 서버 상태 확인: { status: 'ok', time }
export const getHealth = () => request('/health')
