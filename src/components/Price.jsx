import styled from 'styled-components'
import ExampleTag from './ExampleTag.jsx'

// 가격 표시. 0원은 "무료", 그 밖에는 "2,000원" + "예시" 표시.
const Wrap = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.xs};
  font-weight: 700;
  color: ${({ $free, theme }) => ($free ? theme.colors.point : theme.colors.text)};
`

const won = new Intl.NumberFormat('ko-KR')

function Price({ value }) {
  if (value === 0) return <Wrap $free>무료</Wrap>
  return (
    <Wrap>
      {won.format(value)}원 <ExampleTag />
    </Wrap>
  )
}

export default Price
