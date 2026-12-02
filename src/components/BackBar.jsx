import { useLocation, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import Icon from './Icon.jsx'

// 하위 화면 맨 위의 "뒤로 + 제목" 줄. 앱 안에서 들어왔으면 뒤로, 주소로 바로 들어왔으면 fallback으로.
const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.xs};
  padding: ${({ theme }) => `${theme.layout.space.sm} ${theme.layout.space.sm} 0`};
  font-weight: 700;
`

const Back = styled.button`
  display: flex;
  padding: ${({ theme }) => theme.layout.space.sm};
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

function BackBar({ title, fallback = '/' }) {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate(fallback))

  return (
    <Bar>
      <Back onClick={goBack} aria-label="뒤로">
        <Icon name="back" size={22} />
      </Back>
      {title}
    </Bar>
  )
}

export default BackBar
