import { useState } from 'react'
import styled, { keyframes } from 'styled-components'
import Icon from './Icon.jsx'

// 좋아요: 화면 상태만 바뀐다 (PRD: 저장하지 않음)
const pop = keyframes`
  0% { transform: scale(1); }
  40% { transform: scale(1.3); }
  100% { transform: scale(1); }
`

const Btn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 ${({ theme }) => theme.layout.space.sm};
  margin-left: -${({ theme }) => theme.layout.space.sm};
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ $liked, theme }) => ($liked ? theme.colors.point : theme.colors.subText)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;

  svg {
    fill-opacity: ${({ $liked }) => ($liked ? 1 : 0)};
    animation: ${({ $liked }) => ($liked ? pop : 'none')} 0.3s ease;
  }

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

function LikeButton({ count }) {
  const [liked, setLiked] = useState(false)

  const toggle = (e) => {
    e.stopPropagation() // 카드 클릭(상세 이동)으로 번지지 않게
    setLiked((v) => !v)
  }

  return (
    <Btn type="button" $liked={liked} aria-pressed={liked} aria-label="좋아요" onClick={toggle}>
      <Icon name="heart" size={20} />
      {count + (liked ? 1 : 0)}
    </Btn>
  )
}

export default LikeButton
