import { useEffect } from 'react'
import styled, { keyframes } from 'styled-components'

const rise = keyframes`
  from { opacity: 0; transform: translate(-50%, 12px); }
  to { opacity: 1; transform: translate(-50%, 0); }
`

const Box = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(88px + env(safe-area-inset-bottom));
  z-index: 50;
  max-width: calc(100% - 32px);
  padding: 12px 18px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.text};
  color: ${({ theme }) => theme.colors.background};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 600;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  animation: ${rise} 0.2s ease-out;
  transform: translateX(-50%);

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    bottom: 32px;
    /* 좌측 메뉴(220px + 간격 32px)의 절반만큼 오른쪽으로 → 가운데 본문 열 기준 */
    left: calc(50% + 126px);
  }
`

// 잠깐 떴다 사라지는 안내. message가 바뀔 때마다 2초 뒤 onDone을 부른다.
function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(onDone, 2000)
    return () => clearTimeout(timer)
  }, [message, onDone])

  if (!message) return null
  return (
    <Box role="status" aria-live="polite">
      {message}
    </Box>
  )
}

export default Toast
