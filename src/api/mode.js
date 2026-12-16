import { useAuthStore } from '../store/useAuthStore.js'

// 서버 로그인인지, 데모 둘러보기인지. 이 판단은 src/api 안에서만 한다 (화면은 어느 쪽인지 몰라도 된다).
export const isServerMode = () => useAuthStore.getState().mode === 'server'
