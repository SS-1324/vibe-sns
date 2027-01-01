import users from '../mocks/users.json'
import { respond } from './client.js'

// 계정 설정 (PRD F9). 지금은 형식·중복만 검사한다. 백엔드가 생기면 같은 규칙을 서버에서도 검사한다.

// 아이디(@핸들): 사이트 주소(아이디.vibe-sns.app)에도 쓰이므로 주소에 쓸 수 있는 글자만 허용한다.
// 영문 소문자로 시작, 영문 소문자·숫자·하이픈(-), 3~20자, 하이픈으로 끝나거나 연속 불가
export const HANDLE_RULE = '영문 소문자로 시작하고, 영문 소문자·숫자·하이픈(-)으로 3~20자'

export function checkHandleFormat(handle) {
  if (!/^[a-z][a-z0-9-]{2,19}$/.test(handle)) return HANDLE_RULE + '여야 해요.'
  if (handle.endsWith('-') || handle.includes('--')) return '하이픈(-)은 끝에 오거나 두 번 연속 쓸 수 없어요.'
  // 두 번째 사이트부터 주소가 "아이디-2"라서, 다른 회원의 아이디가 같은 모양이면 주소가 겹친다
  if (/-[0-9]+$/.test(handle)) return '‘-숫자’로 끝나는 아이디는 쓸 수 없어요.'
  return null
}

// 다른 사람이 쓰는 아이디인지 (내부 아이디·표시용 아이디 모두 확인)
export const isHandleTaken = (handle, meId) =>
  respond(users.some((u) => u.id !== meId && (u.id === handle || (u.handle ?? u.id) === handle)))

// 비밀번호: 8~64자, 영문과 숫자를 모두 포함. 검사만 하고 어디에도 저장·전송하지 않는다.
export const PASSWORD_RULE = '8~64자, 영문과 숫자를 모두 포함'

export function checkPasswordFormat(password) {
  if (password.length < 8 || password.length > 64) return '비밀번호는 8~64자여야 해요.'
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return '영문과 숫자를 모두 넣어 주세요.'
  // 서버의 비밀번호 해시(BCrypt)가 72바이트까지만 받는다 (한글은 한 글자가 3바이트)
  if (new TextEncoder().encode(password).length > 72) return '비밀번호가 너무 길어요. 한글 · 이모지를 줄여 주세요.'
  return null
}
