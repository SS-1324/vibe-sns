import { request } from './http.js'

// 마이페이지 (서버). 서버에 로그인한 경우에만 부른다. 실패하면 ApiError(code, message, fieldErrors).

export const getMe = () => request('/members/me')

// 다른 사람 프로필 (공개). id는 "m-12" 모양
export const getMember = (id) => request(`/members/${encodeURIComponent(id)}`)

// { name, bio } → 바뀐 내 정보
export const updateMyProfile = (profile) => request('/members/me', { method: 'PATCH', body: profile })

export const changeMyHandle = (handle) => request('/members/me/handle', { method: 'PATCH', body: { handle } })

// 다른 기기의 로그인은 끝나고, 이 기기는 새 { accessToken, member }를 받는다
export const changeMyPassword = (currentPassword, newPassword) =>
  request('/members/me/password', { method: 'PATCH', body: { currentPassword, newPassword } })

export const withdrawMe = (password) => request('/members/me/withdraw', { method: 'POST', body: { password } })

// 프로필 이미지 (JPG · PNG, 5MB, 가로 · 세로 4096px 이하). 서버가 다시 검사하고, 1024px로 줄이고 부가 정보를 지워 저장한다.
export const PROFILE_IMAGE_LIMIT = { maxBytes: 5 * 1024 * 1024, types: ['image/jpeg', 'image/png'] }

export function uploadMyAvatar(file) {
  const body = new FormData()
  body.append('image', file)
  // 사진은 크기가 커서 응답을 조금 더 기다린다
  return request('/members/me/profile-image', { method: 'PUT', body, timeoutMs: 30000 })
}

export const removeMyAvatar = () => request('/members/me/profile-image', { method: 'DELETE' })
