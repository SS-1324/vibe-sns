import { useState } from 'react'
import styled, { keyframes } from 'styled-components'
import { isServerPost, setLike } from '../api/posts.js'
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

// 서버 글: 서버에 저장한다 (한 사람이 한 번만). 예시 글: 화면에서만 켜고 끈다.
function LikeButton({ post }) {
  const server = isServerPost(post.id)
  const [state, setState] = useState({ liked: Boolean(post.likedByMe), count: post.likes ?? 0 })
  const [busy, setBusy] = useState(false)

  const toggle = async (e) => {
    e.stopPropagation() // 카드 클릭(상세 이동)으로 번지지 않게
    if (!server) return setState((s) => ({ liked: !s.liked, count: s.count + (s.liked ? -1 : 1) }))
    if (busy) return
    setBusy(true)
    try {
      const result = await setLike(post.id, !state.liked)
      setState({ liked: result.active, count: result.count })
    } catch {
      // 실패하면 그대로 둔다 (서버가 꺼졌거나 로그인이 끝남)
    }
    setBusy(false)
  }

  return (
    <Btn type="button" $liked={state.liked} aria-pressed={state.liked} aria-label="좋아요" onClick={toggle}>
      <Icon name="heart" size={20} />
      {state.count}
    </Btn>
  )
}

export default LikeButton
