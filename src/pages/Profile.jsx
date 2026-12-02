import styled from 'styled-components'
import PagePlaceholder from '../components/PagePlaceholder.jsx'
import PlanBadge from '../components/PlanBadge.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S13 프로필: 화면 전체는 T16에서 만든다. 지금은 T15 완료 조건(결제 후 프리미엄 배지)만 먼저 붙여 둔다.
const Head = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md} 0;

  img {
    width: 44px;
    height: 44px;
    border-radius: 50%;
  }
`

function Profile() {
  const me = useAuthStore((s) => s.user)
  return (
    <>
      <Head>
        <img src={me?.avatar} alt="" />
        <strong>{me?.name}</strong>
        <PlanBadge />
      </Head>
      <PagePlaceholder code="S13" title="프로필" task="T16" />
    </>
  )
}

export default Profile
