import { useAuthStore } from '../store/useAuthStore.js'

// 실제 서버 요청 한곳. 서버 응답 { success, data, error }를 해석해 성공이면 data를, 실패면 ApiError를 던진다.
// 화면은 이 파일을 직접 부르지 않고 src/api/*.js 함수만 부른다.
// 로그인 상태면 access token을 붙이고, 만료됐으면 한 번 재발급한 뒤 원래 요청을 다시 보낸다.

export const API_BASE = '/api/v1'
const TIMEOUT_MS = 10000

export class ApiError extends Error {
  constructor(code, message, { status = 0, fieldErrors = {} } = {}) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

// 서버에 닿지 못했을 때(꺼짐 · 네트워크 끊김 · 시간 초과)
export function networkError(error) {
  return error?.name === 'TimeoutError' || error?.name === 'AbortError'
    ? new ApiError('TIMEOUT', '응답이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.')
    : new ApiError('NETWORK_ERROR', '서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요.')
}

// 오류를 한 줄 안내로: 칸 오류가 있으면 그것부터
export const messageOf = (error) => Object.values(error.fieldErrors ?? {})[0] ?? error.message

// 404면 null, 다른 오류는 그대로 던진다
export const orNull = (promise) =>
  promise.catch((error) => {
    if (error.status === 404) return null
    throw error
  })

const isTemporary = (error) => error?.code === 'NETWORK_ERROR' || error?.code === 'TIMEOUT'

export async function parseResponse(response) {
  // 본문이 없거나 JSON이 아닌 응답(프록시 오류 페이지 등)도 처리한다
  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = null
  }

  if (response.ok && body?.success !== false) return body?.data ?? null

  // 백엔드가 꺼져 있으면 개발 서버(Vite) 프록시가 우리 형식이 아닌 5xx를 대신 돌려준다
  if (!body?.error && [500, 502, 503, 504].includes(response.status)) throw networkError(null)

  const error = body?.error ?? {}
  throw new ApiError(error.code ?? 'UNKNOWN_ERROR', error.message ?? '요청을 처리하지 못했어요.', {
    status: response.status,
    fieldErrors: error.fieldErrors ?? {},
  })
}

// 보안: 우리 API 경로("/auth/login" 모양)만 받는다. 외부 주소로 토큰이 새어 나가지 않게.
function toUrl(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    throw new Error(`API 경로는 "/"로 시작하는 내부 경로여야 해요: ${path}`)
  }
  return `${API_BASE}${path}`
}

async function send(path, { method = 'GET', body, headers = {}, timeoutMs = TIMEOUT_MS, keepalive = false, anonymous = false } = {}) {
  const requestHeaders = { Accept: 'application/json', ...headers }
  const { accessToken } = useAuthStore.getState()
  if (accessToken && !anonymous) requestHeaders.Authorization = `Bearer ${accessToken}`

  // 파일 업로드(FormData)는 브라우저가 Content-Type을 정하게 둔다
  let requestBody
  if (body instanceof FormData) {
    requestBody = body
  } else if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    requestBody = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(toUrl(path), {
      method,
      headers: requestHeaders,
      body: requestBody,
      keepalive,
      credentials: 'same-origin', // refresh token 쿠키는 같은 출처에만
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (error) {
    throw networkError(error)
  }
  return parseResponse(response)
}

export async function request(path, options) {
  try {
    return await send(path, options)
  } catch (error) {
    // 만료(TOKEN_EXPIRED), 또는 서버가 다시 켜지며 서명 키가 바뀐 경우(TOKEN_INVALID): 재발급 → 원래 요청을 한 번만 다시 보낸다 (다시 실패하면 그대로 오류)
    if (!['TOKEN_EXPIRED', 'TOKEN_INVALID'].includes(error?.code)) throw error
    const token = await refreshAccessToken()
    if (!token) throw new ApiError('AUTH_REQUIRED', '로그인이 필요해요.', { status: 401 })
    return send(path, options)
  }
}

// ── access token 재발급 ──
// refresh token은 쓸 때마다 바뀐다. 같은 쿠키로 두 번 보내면 두 번째가 실패해 로그아웃되므로,
// 여러 곳에서 동시에 불러도 요청은 한 번만 보내고 모두 같은 결과를 기다린다.
// 탭이 여러 개면 쿠키를 함께 쓰므로, 브라우저 잠금(Web Locks)으로 한 탭씩 차례로 보낸다.
let refreshing = null

// 결과: 새 access token, 로그인 안 한 상태면 null. 쿠키가 틀렸으면 로그인 정보를 지우고 오류를 던진다.
export function refreshAccessToken() {
  if (!refreshing) {
    refreshing = oneTabAtATime(requestRefresh).finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

// 잠금은 https · localhost에서만 쓸 수 있다. 없으면 그냥 보낸다.
// ── 로그아웃 ──
// 서버에 닿지 못하면 쿠키가 남아, 다시 열었을 때 로그인이 되살아난다. 그래서 "로그아웃하는 중"을 적어 두고,
// 서버가 받아 줄 때까지 이 브라우저에서는 로그인을 복원하지 않는다. (적는 것은 표시뿐, 토큰은 저장하지 않는다)
const LOGOUT_PENDING = 'vibe-sns:logout-pending'
const isLogoutPending = () => localStorage.getItem(LOGOUT_PENDING) !== null

export async function requestLogout() {
  localStorage.setItem(LOGOUT_PENDING, '1')
  await oneTabAtATime(finishLogout)
}

// 밀린 로그아웃이 있으면 서버에 알린다. 실패하면 표시를 남겨 다음에 다시 한다.
async function finishLogout() {
  if (!isLogoutPending()) return
  // 쿠키만 보고 지우는 요청이라 토큰을 붙이지 않는다 (만료된 토큰 때문에 거절되지 않게)
  await send('/auth/logout', { method: 'POST', anonymous: true })
  localStorage.removeItem(LOGOUT_PENDING)
}

// 새로 로그인하기 전에: 새 로그인까지 막히지 않게, 서버에 닿지 못했으면 오류를 던진다
export const settleLogout = () => oneTabAtATime(finishLogout)

const oneTabAtATime = (task) => (navigator.locks ? navigator.locks.request('vibe-sns:refresh', task) : task())

async function requestRefresh() {
  const store = useAuthStore.getState
  // 기다리는 사이 사용자가 새로 로그인 · 로그아웃했다면 늦게 온 결과로 그 상태를 덮어쓰지 않는다
  const tokenAtStart = store().accessToken
  const isStale = () => store().accessToken !== tokenAtStart

  // 밀린 로그아웃이 있으면 재발급하지 않고 그것부터 끝낸다 (다른 탭도 함께 로그아웃된다)
  if (isLogoutPending()) {
    if (store().mode === 'server') store().clear()
    await finishLogout().catch(() => {})
    return null
  }

  try {
    // 재발급 실패가 다시 재발급을 부르지 않도록 request()가 아니라 send()를 쓴다
    const data = await send('/auth/refresh', { method: 'POST' })
    if (isStale()) return store().accessToken
    if (!data) {
      if (store().mode === 'server') store().clear()
      return null
    }
    store().setSession(data)
    return data.accessToken
  } catch (error) {
    // 서버가 잠깐 꺼진 경우는 로그인 정보를 지우지 않는다
    if (!isStale() && !isTemporary(error) && store().mode === 'server') store().clear()
    throw error
  }
}
