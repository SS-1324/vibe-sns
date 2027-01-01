import { useState } from 'react'
import styled from 'styled-components'
import { messageOf } from '../api/http.js'
import { deletePost } from '../api/posts.js'
import BottomSheet from './BottomSheet.jsx'
import Button from './Button.jsx'

// 내 글의 "더 보기" 메뉴: 삭제. 되돌릴 수 없어서 한 번 더 묻는다.
const More = styled.button`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -12px -12px -12px auto; /* 누르는 넓이는 44px로 두고, 줄 높이는 늘리지 않는다 */
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.lg};
  font-weight: 700;
  flex-shrink: 0;
`

// span이면 카드 머리줄의 흐린 글자색이 시트 안까지 묻어 들어온다
const Stop = styled.div`
  display: contents;
  white-space: normal;
`

const ErrorText = styled.p`
  && {
    color: ${({ theme }) => theme.colors.text};
    font-weight: 700;
  }
`

// 카드 전체가 "상세로 가기" 링크라서, 이 안의 클릭 · 키 입력이 카드로 번지지 않게 막는다
const stop = (e) => e.stopPropagation()

function PostMenu({ post, onDeleted }) {
  const [step, setStep] = useState(null) // null | 'menu' | 'confirm'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const close = () => {
    setStep(null)
    setError('')
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      await deletePost(post)
      onDeleted?.()
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
    }
  }

  return (
    <Stop onClick={stop} onKeyDown={stop}>
      <More type="button" aria-label="글 더 보기" onClick={() => setStep('menu')}>
        ⋯
      </More>

      {step === 'menu' && (
        <BottomSheet label="글 더 보기" onClose={close}>
          <h2>내 글</h2>
          <Button type="button" $variant="secondary" onClick={() => setStep('confirm')}>
            삭제
          </Button>
          <Button type="button" $variant="secondary" onClick={close}>
            닫기
          </Button>
        </BottomSheet>
      )}

      {step === 'confirm' && (
        <BottomSheet label="글 삭제 확인" onClose={close}>
          <h2>이 글을 삭제할까요?</h2>
          <p>글과 올린 사진, 좋아요와 리포스트가 모두 지워지고 되돌릴 수 없어요.</p>
          {error && <ErrorText role="alert">{error}</ErrorText>}
          <Button type="button" onClick={remove} disabled={busy}>
            {busy ? '지우는 중…' : '완전히 삭제'}
          </Button>
          <Button type="button" $variant="secondary" onClick={close} disabled={busy}>
            취소
          </Button>
        </BottomSheet>
      )}
    </Stop>
  )
}

export default PostMenu
