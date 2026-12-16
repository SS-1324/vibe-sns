import { Link } from 'react-router-dom'
import styled from 'styled-components'

// 로그인 · 회원가입 화면이 함께 쓰는 스타일 조각

export const Screen = styled.div`
  min-height: 100vh;
  max-width: 430px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md};
`

export const Head = styled.div`
  text-align: center;

  strong {
    display: block;
    font-size: 2rem;
    font-weight: 900;
    color: ${({ theme }) => theme.colors.point};
  }

  p {
    margin: ${({ theme }) => theme.layout.space.sm} 0 0;
    color: ${({ theme }) => theme.colors.subText};
  }
`

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

export const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;

  input {
    height: 52px;
    padding: 0 ${({ theme }) => theme.layout.space.md};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.md};
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
    font-weight: 400;
    outline: none;

    &:focus {
      border-color: ${({ theme }) => theme.colors.point};
    }
  }
`

export const Notice = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  line-height: 1.6;
`

export const Again = styled(Link)`
  align-self: center;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-decoration: underline;
`

export const FieldError = styled.small.attrs({ role: 'alert' })`
  color: #d64545;
  font-weight: 400;
`

export const FieldHint = styled.small`
  color: ${({ theme }) => theme.colors.subText};
  font-weight: 400;
`
