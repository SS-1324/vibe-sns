import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { handleOf } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import { MenuRow } from '../components/SettingsUI.jsx'
import { Group } from '../components/settingsStyles.js'
import { useAuthStore } from '../store/useAuthStore.js'

// S22 설정: 계정 · 알림 · 접근성 · 고객센터 · 약관
const Logout = styled.button`
  min-height: 48px;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
  font: inherit;
  font-weight: 700;
  text-align: left;
`

function Settings() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  return (
    <>
      <BackBar title="설정" fallback="/profile" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>설정</h1>
      <Group>
        <h2>내 계정</h2>
        <MenuRow to="/settings/account" icon="profile" title="계정" desc={`@${handleOf(me)} · 아이디 · 비밀번호 · 탈퇴`} />
      </Group>
      <Group>
        <h2>앱 설정</h2>
        <MenuRow to="/settings/notifications" icon="bell" title="알림" desc="받을 알림 종류 고르기" />
        <MenuRow to="/settings/accessibility" icon="settings" title="접근성" desc="글자 크기 · 움직임 줄이기" />
      </Group>
      <Group>
        <h2>도움</h2>
        <MenuRow to="/settings/help" icon="search" title="고객센터" desc="자주 묻는 질문 · 1:1 문의" />
        <MenuRow to="/settings/terms" icon="lock" title="약관 및 정책" desc="이용약관 · 개인정보 처리방침" />
      </Group>
      <Group>
        <Logout
          type="button"
          onClick={() => {
            logout()
            navigate('/login', { replace: true })
          }}
        >
          로그아웃
        </Logout>
      </Group>
    </>
  )
}

export default Settings
