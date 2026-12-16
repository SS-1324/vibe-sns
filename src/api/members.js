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
