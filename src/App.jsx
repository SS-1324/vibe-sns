import styled from 'styled-components'

const Title = styled.h1`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.lg};
  color: ${({ theme }) => theme.colors.point};
  font-size: ${({ theme }) => theme.layout.fontSize.xl};
`

function App() {
  return <Title>vibe-sns</Title>
}

export default App
