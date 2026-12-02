import { useLocation } from 'react-router-dom'
import styled from 'styled-components'

// T5용 빈 화면. 각 화면은 해당 태스크에서 이 자리를 실제 내용으로 바꾼다.
const Box = styled.section`
  margin: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.lg};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const Code = styled.span`
  display: inline-block;
  padding: 2px ${({ theme }) => theme.layout.space.sm};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const Title = styled.h1`
  margin: ${({ theme }) => theme.layout.space.sm} 0;
  font-size: ${({ theme }) => theme.layout.fontSize.xl};
`

const Meta = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

function PagePlaceholder({ code, title, task }) {
  const { pathname } = useLocation()
  return (
    <Box>
      <Code>{code}</Code>
      <Title>{title}</Title>
      <Meta>
        {pathname} · {task}에서 만듭니다
      </Meta>
    </Box>
  )
}

export default PagePlaceholder
