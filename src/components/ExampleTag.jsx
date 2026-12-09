import styled from 'styled-components'

// 예시값 옆에 붙이는 작은 "예시" 표시 (PRD: 예시값이 보이는 곳에는 "예시" 표시)
const Tag = styled.span`
  padding: 1px 6px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.subText};
  font-size: 0.625rem;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  flex-shrink: 0;
`

function ExampleTag() {
  return <Tag>예시</Tag>
}

export default ExampleTag
