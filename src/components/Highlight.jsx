import styled from 'styled-components'

// 글 안에서 검색어와 같은 부분을 강조한다 (대소문자 무시). 정규식을 쓰지 않아 특수문자도 안전하다.
const Mark = styled.mark`
  padding: 0 1px;
  border-radius: 3px;
  background: ${({ theme }) => theme.colors.point}33;
  color: inherit;
  font-weight: 700;
`

function Highlight({ text = '', query = '' }) {
  const q = query.trim().toLowerCase()
  if (!q) return text
  const lower = text.toLowerCase()
  const parts = []
  let from = 0
  let at = lower.indexOf(q)
  while (at !== -1) {
    if (at > from) parts.push(text.slice(from, at))
    parts.push(<Mark key={at}>{text.slice(at, at + q.length)}</Mark>)
    from = at + q.length
    at = lower.indexOf(q, from)
  }
  parts.push(text.slice(from))
  return <>{parts}</>
}

export default Highlight
