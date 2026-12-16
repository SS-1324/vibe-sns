import { request } from './http.js'

// 회원가입 · 로그인 (서버). 실패하면 ApiError(code, message, fieldErrors)를 던진다.

// { handle, name, password } → 가입한 회원 { id, handle, name, bio, avatar }
export const signup = (form) => request('/auth/signup', { method: 'POST', body: form })

// 아이디를 쓸 수 있는지 → { available, message }
export const checkHandleAvailable = (handle) =>
  request(`/auth/handle-available?handle=${encodeURIComponent(handle)}`)
