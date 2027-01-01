import { useAuthStore } from '../store/useAuthStore.js'
import { refreshAccessToken, request, requestLogout, settleLogout } from './http.js'
import { flushSiteEdits } from './sites.js'
import { forgetMembers } from './users.js'

// 회원가입 · 로그인 · 로그아웃 (서버). 실패하면 ApiError(code, message, fieldErrors)를 던진다.

// { handle, name, password } → 가입한 회원 { id, handle, name, bio, avatar }
// 가입 → 바로 로그인 (가입 응답에는 토큰이 없어서 같은 아이디 · 비밀번호로 로그인을 한 번 더 한다)
export async function signupAndSignIn(form) {
  await request('/auth/signup', { method: 'POST', body: form })
  return signIn(form.handle, form.password)
}

// 아이디를 쓸 수 있는지 → { available, message }
export const checkHandleAvailable = (handle) =>
  request(`/auth/handle-available?handle=${encodeURIComponent(handle)}`)

// 로그인: access token은 메모리(저장소 상태)에만, refresh token은 서버가 HttpOnly 쿠키로 준다
export async function signIn(handle, password) {
  await settleLogout()
  const data = await request('/auth/login', { method: 'POST', body: { handle, password } })
  useAuthStore.getState().setSession(data)
  return data.member
}

// 로그아웃: 서버 로그인이면 서버에서 refresh token을 지운다. 서버에 닿지 못해도 이 브라우저에서는 로그아웃한다.
export async function signOut() {
  const { mode, clear } = useAuthStore.getState()
  if (mode === 'server') {
    await flushSiteEdits() // 아직 저장하지 않은 사이트 편집
    // 서버에 닿지 못하면 표시를 남겨 두었다가, 다음에 열 때 마저 끝낸다
    await requestLogout().catch(() => {})
  }
  clear()
  forgetMembers()
}

// 앱을 켜면 한 번: 쿠키가 있으면 로그인을 복원한다. 데모 둘러보기는 복원할 것이 없다.
export async function restoreSession() {
  const { mode, markRestored } = useAuthStore.getState()
  if (mode === 'demo') return markRestored()
  try {
    await refreshAccessToken()
  } catch {
    // 복원 실패(서버 꺼짐 · 쿠키 만료)면 로그인 화면으로 간다
  } finally {
    useAuthStore.getState().markRestored()
  }
}
