import { useAuthStore } from '../store/useAuthStore.js'
import { isHandleTaken } from './account.js'
import { ApiError } from './http.js'
import { changeMyHandle, changeMyPassword, updateMyProfile, withdrawMe } from './members.js'
import { isServerMode } from './mode.js'
import { afterHandleChange } from './sites.js'

// 내 계정 (설정 화면). 서버 로그인이면 서버에서, 데모 둘러보기면 이 브라우저에서만 처리한다.
// 화면은 accountOptions()가 알려 주는 대로 칸을 보여 주고, 아래 함수만 부른다.

export function accountOptions() {
  return isServerMode()
    ? {
        canEditProfile: true,
        withdrawNeedsPassword: true,
        dataPlace: '서버',
        withdrawNote: '서버의 계정도 탈퇴 처리돼요. 같은 아이디 · 비밀번호로 다시 로그인할 수 없어요.',
      }
    : {
        canEditProfile: false,
        withdrawNeedsPassword: false,
        dataPlace: '이 브라우저',
        withdrawNote: '데모 둘러보기라 서버의 계정은 없어요.',
      }
}

// 아이디 바꾸기 → 바뀐 아이디. 실패하면 ApiError(fieldErrors.handle)
export async function changeHandle(next) {
  const { user, changeHandle: setHandle } = useAuthStore.getState()
  const current = user.handle ?? user.id
  if (isServerMode()) {
    await changeMyHandle(next)
  } else if (await isHandleTaken(next, user.id)) {
    const text = `@${next}은(는) 이미 다른 사람이 쓰고 있어요.`
    throw new ApiError('HANDLE_TAKEN', text, { fieldErrors: { handle: text } })
  }
  setHandle(next)
  await afterHandleChange(current, next)
  return next
}

// 비밀번호 바꾸기 → 안내 문구. 데모는 형식만 확인하고 저장하지 않는다.
export async function changePassword(currentPassword, newPassword) {
  if (!isServerMode()) return '형식이 맞아요. 데모 둘러보기라 비밀번호는 저장하지 않았어요.'
  useAuthStore.getState().setSession(await changeMyPassword(currentPassword, newPassword))
  return '비밀번호를 바꿨어요. 다른 기기의 로그인은 모두 끝났어요.'
}

// 이름 · 소개 저장 (서버 로그인만)
export async function saveProfile(profile) {
  const member = await updateMyProfile(profile)
  useAuthStore.getState().updateUser({ name: member.name, bio: member.bio ?? '' })
  return member
}

// 탈퇴: 서버 계정(서버 로그인이면) → 이 브라우저의 vibe-sns 데이터 전부 지우기
export async function withdraw(password) {
  if (isServerMode()) await withdrawMe(password)
  useAuthStore.getState().clear()
  Object.keys(localStorage)
    .filter((key) => key.startsWith('vibe-sns'))
    .forEach((key) => localStorage.removeItem(key))
}
