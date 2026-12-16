import { useAuthStore } from '../store/useAuthStore.js'
import { usePlanStore } from '../store/usePlanStore.js'
import { EMPTY_THEMES, useThemeStore } from '../store/useThemeStore.js'
import { defaultTheme } from '../themes/defaultTheme.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// 내 요금제 · 받은 테마 · 적용한 테마 (PRD F4 · F5 · F17). 결제는 가짜다.
// - 서버 로그인: 서버에 저장. 유료 테마는 구매해야 받을 수 있고, 받은 테마만 적용할 수 있다 (서버가 검사).
// - 데모 둘러보기: 이 브라우저에만 저장.
// 화면은 아래 함수만 부르고, 지금 값은 useThemeStore · usePlanStore에서 읽는다.

const themes = () => useThemeStore.getState()
const plans = () => usePlanStore.getState()

// 서버 응답 { plan, ownedIds, appliedId, appliedName, appliedDesign } → 화면 값
function takeServerState(state) {
  themes().setThemes(state)
  plans().setPlan(state.plan)
  return state
}

// 로그인 상태가 바뀌면 그 계정의 값으로 바꾼다
export async function syncMyThemes() {
  const { mode } = useAuthStore.getState()
  if (mode === 'demo') {
    themes().setThemes(themes().demo)
    plans().setPlan(plans().demoPlan)
    return
  }
  themes().setThemes(EMPTY_THEMES)
  plans().setPlan('free')
  if (mode !== 'server') return
  themes().setSyncing(true)
  try {
    takeServerState(await request('/members/me/themes'))
  } catch {
    // 서버에 닿지 못하면 기본 테마 그대로 둔다
  } finally {
    themes().setSyncing(false)
  }
}

// 받기(무료) · 구매(유료, 가짜 결제). 실패하면 ApiError
export async function acquireTheme(theme, method = 'card') {
  if (isServerMode()) {
    return takeServerState(
      await request(`/members/me/themes/${encodeURIComponent(theme.id)}`, {
        method: 'POST',
        body: theme.price > 0 ? { method } : {},
      }),
    )
  }
  const { ownedIds } = themes()
  if (!ownedIds.includes(theme.id)) themes().setThemes({ ...themes(), ownedIds: [...ownedIds, theme.id] }, { demo: true })
}

// 적용. theme이 null이거나 기본 테마면 기본으로 되돌린다
export async function applyTheme(theme) {
  const toDefault = !theme || theme.id === defaultTheme.id
  if (isServerMode()) {
    const state = await request('/members/me/applied-theme', {
      method: 'PUT',
      body: { themeId: toDefault ? null : theme.id },
    })
    themes().endPreview()
    return takeServerState(state)
  }
  const next = toDefault
    ? { appliedId: defaultTheme.id, appliedName: defaultTheme.name, appliedDesign: null }
    : { appliedId: theme.id, appliedName: theme.name, appliedDesign: theme.design }
  themes().setThemes({ ...themes(), ...next }, { demo: true })
  themes().endPreview()
}

// 프리미엄 시작 (가짜 결제) · 시연용 무료로 되돌리기
export async function upgradePlan(method) {
  if (isServerMode()) return takeServerState(await request('/members/me/plan/premium', { method: 'POST', body: { method } }))
  plans().setPlan('premium', { demo: true })
}

export async function downgradePlan() {
  if (isServerMode()) return takeServerState(await request('/members/me/plan/premium', { method: 'DELETE' }))
  plans().setPlan('free', { demo: true })
}

// 로그인 · 로그아웃 · 계정이 바뀌면 바로(화면을 그리기 전에) 받는 중으로 표시하고 다시 받는다
useAuthStore.subscribe((state, prev) => {
  if (state.mode === prev.mode && state.user?.id === prev.user?.id) return
  if (state.mode === 'server') themes().setSyncing(true)
  syncMyThemes()
})
