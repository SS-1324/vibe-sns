import styled from 'styled-components'

// 설정 화면들이 함께 쓰는 스타일 조각: 묶음, 입력칸, 버튼, 결과 안내

export const Group = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};
  border-bottom: 8px solid ${({ theme }) => theme.colors.surface};

  > h2 {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 700;
  }

  > p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    line-height: 1.6;
  }
`

export const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.xs};
  font-weight: 700;

  input,
  textarea,
  select {
    min-height: 44px;
    padding: 0 ${({ theme }) => theme.layout.space.md};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.md};
    background: ${({ theme }) => theme.colors.background};
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
    font-weight: 400;
  }

  textarea {
    min-height: 120px;
    padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
    resize: vertical;
  }

  small {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 400;
  }
`

export const Primary = styled.button`
  min-height: 46px;
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $danger, theme }) => ($danger ? '#d64545' : theme.colors.point)};
  color: ${({ $danger, theme }) => ($danger ? '#fff' : theme.colors.onPoint)};
  font: inherit;
  font-weight: 700;

  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`

// 결과 안내: ok면 성공(포인트 색), 아니면 오류(빨강)
export const Notice = styled.p.attrs({ role: 'status' })`
  margin: 0;
  color: ${({ $ok, theme }) => ($ok ? theme.colors.point : '#d64545')};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`
