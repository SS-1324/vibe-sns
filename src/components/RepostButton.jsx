import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { repostState, setRepost } from '../api/posts.js'
import BottomSheet from './BottomSheet.jsx'
import Icon from './Icon.jsx'

// 리포스트 버튼: 누르면 "리포스트(취소) / 인용하기"를 고르는 시트가 열린다.
// 리포스트는 저장되어 새로고침해도 유지된다 (서버 또는 데모면 브라우저 — api가 정한다).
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
  color: ${({ $on, theme }) => ($on ? theme.colors.point : theme.colors.subText)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

const Choice = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  min-height: 48px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
  font-weight: 700;
  text-align: left;
`

const Cancel = styled.button`
  min-height: 44px;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
  font-weight: 700;
`

// 카드 전체가 "상세로 가기" 링크라서, 이 안의 클릭·키 입력이 카드로 번지지 않게 막는다
const Stop = styled.span`
  display: inline-flex;
`
const stop = (e) => e.stopPropagation()

function RepostButton({ post }) {
  const navigate = useNavigate()
  const [state, setState] = useState(() => repostState(post))
  const [open, setOpen] = useState(false)
  const reposted = state.active
  const count = state.count

  const toggleRepost = async () => {
    try {
      setState(await setRepost(post, !state.active))
    } catch {
      // 실패하면 그대로 둔다
    }
  }

  return (
    <Stop onClick={stop} onKeyDown={stop}>
      <Btn
        type="button"
        $on={reposted}
        aria-pressed={reposted}
        aria-label={reposted ? '리포스트함, 선택 열기' : '리포스트 · 인용'}
        onClick={() => setOpen(true)}
      >
        <Icon name="repost" size={20} />
        {count}
      </Btn>

      {open && (
        <BottomSheet label="리포스트 · 인용" onClose={() => setOpen(false)}>
          <h2>이 글을 퍼갈까요?</h2>
          <Choice
            type="button"
            onClick={() => {
              toggleRepost()
              setOpen(false)
            }}
          >
            <Icon name="repost" size={22} />
            {reposted ? '리포스트 취소' : '리포스트'}
          </Choice>
          <Choice type="button" onClick={() => navigate(`/compose?quote=${post.id}`)}>
            <Icon name="create" size={22} />
            인용하기 (내 한마디 붙이기)
          </Choice>
          <Cancel type="button" onClick={() => setOpen(false)}>
            닫기
          </Cancel>
        </BottomSheet>
      )}
    </Stop>
  )
}

export default RepostButton
