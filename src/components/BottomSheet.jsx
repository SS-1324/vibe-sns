import { useEffect } from 'react'
import styled, { keyframes } from 'styled-components'

// 아래에서 올라오는 안내 시트. 바깥을 누르거나 Esc를 누르면 닫힌다. 넓은 화면에서는 가운데 대화상자.
const slideUp = keyframes`
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
`

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    align-items: center;
  }
`

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  width: 100%;
  max-width: 480px;
  max-height: 90dvh;
  overflow-y: auto;
  padding: ${({ theme }) => theme.layout.space.lg};
  padding-bottom: calc(${({ theme }) => theme.layout.space.lg} + env(safe-area-inset-bottom));
  border-radius: ${({ theme }) => `${theme.layout.radius.lg} ${theme.layout.radius.lg} 0 0`};
  background: ${({ theme }) => theme.colors.background};
  animation: ${slideUp} 0.2s ease-out;

  h2 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
  }

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    border-radius: ${({ theme }) => theme.layout.radius.lg};
  }
`

function BottomSheet({ label, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <Overlay onClick={onClose}>
      <Panel role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        {children}
      </Panel>
    </Overlay>
  )
}

export default BottomSheet
