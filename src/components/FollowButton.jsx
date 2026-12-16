import { useState } from 'react'
import styled from 'styled-components'
import { useFollows } from '../hooks/useFollows.js'
import { setFollow } from '../api/follows.js'
import BottomSheet from './BottomSheet.jsx'

// 팔로우 버튼: 팔로우 / 맞팔로우(상대가 나를 팔로우 중) / 팔로잉.
// "팔로잉"을 누르면 취소할지 한 번 묻는다. 나 자신에게는 보이지 않는다.
const Btn = styled.button`
  flex-shrink: 0;
  min-height: ${({ $small }) => ($small ? '32px' : '40px')};
  padding: 0 ${({ $small }) => ($small ? '12px' : '18px')};
  border: 1px solid ${({ $on, theme }) => ($on ? theme.colors.border : theme.colors.point)};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $on, theme }) => ($on ? theme.colors.background : theme.colors.point)};
  color: ${({ $on, theme }) => ($on ? theme.colors.text : theme.colors.onPoint)};
  font: inherit;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
  white-space: nowrap;
`

const Row = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.sm};

  button {
    flex: 1;
    min-height: 44px;
    border: 0;
    border-radius: ${({ theme }) => theme.layout.radius.full};
    font: inherit;
    font-weight: 700;
  }

  button:first-child {
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
  }

  button:last-child {
    background: ${({ theme }) => theme.colors.point};
    color: ${({ theme }) => theme.colors.onPoint};
  }
`

// 링크·카드 안에 놓여도 클릭이 바깥으로 번지지 않게
const Stop = styled.span`
  display: inline-flex;
`
const stop = (e) => e.stopPropagation()

function FollowButton({ userId, name, small = false }) {
  const f = useFollows()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)

  // 실패하면 그대로 둔다 (서버가 꺼졌거나 로그인이 끝남)
  const change = async (on) => {
    if (busy) return
    setBusy(true)
    try {
      await setFollow(userId, on)
    } catch {
      // 버튼은 바뀌지 않는다
    }
    setBusy(false)
  }

  if (!f.ready || userId === f.meId) return null
  const on = f.isFollowing(userId)
  const label = on ? '팔로잉' : f.followsMe(userId) ? '맞팔로우' : '팔로우'

  return (
    <Stop onClick={stop} onKeyDown={stop}>
      <Btn
        type="button"
        $on={on}
        $small={small}
        aria-pressed={on}
        aria-busy={busy}
        aria-label={`${name ?? userId}님 ${label}`}
        onClick={(e) => {
          e.preventDefault() // 링크 안에 있을 때 이동하지 않게
          if (on) setAsking(true)
          else change(true)
        }}
      >
        {label}
      </Btn>
      {asking && (
        <BottomSheet label="팔로우 취소" onClose={() => setAsking(false)}>
          <h2>{name ?? userId}님 팔로우를 취소할까요?</h2>
          <p>취소하면 홈의 팔로잉 탭에 이 사람의 글이 보이지 않아요.</p>
          <Row>
            <button type="button" onClick={() => setAsking(false)}>
              그대로 두기
            </button>
            <button
              type="button"
              onClick={() => {
                change(false)
                setAsking(false)
              }}
            >
              팔로우 취소
            </button>
          </Row>
        </BottomSheet>
      )}
    </Stop>
  )
}

export default FollowButton
