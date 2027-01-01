import styled from 'styled-components'

// 피드 · 프로필 아래: 서버 연결 안내와 "더 불러오기"
const Notice = styled.p.attrs({ role: 'alert' })`
  margin: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  line-height: 1.6;
`

const More = styled.button`
  display: block;
  width: calc(100% - 32px);
  min-height: 48px;
  margin: ${({ theme }) => theme.layout.space.md} auto;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-weight: 700;
`

export function ServerNotice({ message }) {
  if (!message) return null
  return <Notice>{message} 잠시 뒤 다시 열어 주세요.</Notice>
}

// 서버에 닿지 못했을 때: "없어요"와 구분하고 바로 다시 시도할 수 있게 한다
const Retry = styled.button`
  display: block;
  min-height: 44px;
  margin-top: ${({ theme }) => theme.layout.space.sm};
  padding: 0 ${({ theme }) => theme.layout.space.lg};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-weight: 700;
`

export function LoadFailed({ onRetry }) {
  return (
    <Notice>
      불러오지 못했어요. 서버 연결을 확인해 주세요.
      <Retry type="button" onClick={onRetry}>
        다시 시도
      </Retry>
    </Notice>
  )
}

export function MoreButton({ timeline }) {
  if (!timeline.nextCursor) return null
  return (
    <More type="button" onClick={timeline.loadMore} disabled={timeline.loadingMore}>
      {timeline.loadingMore ? '불러오는 중…' : '더 불러오기'}
    </More>
  )
}
