import styled, { css } from 'styled-components'

// 공통 버튼. 크기는 layout(고정), 색은 테마 토큰. $variant: primary | secondary | ghost
const variants = {
  primary: css`
    background: ${({ theme }) => theme.colors.point};
    color: ${({ theme }) => theme.colors.onPoint};
    border-color: ${({ theme }) => theme.colors.point};
  `,
  secondary: css`
    background: transparent;
    color: ${({ theme }) => theme.colors.text};
    border-color: ${({ theme }) => theme.colors.border};
  `,
  ghost: css`
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    border-color: transparent;
  `,
}

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  min-height: 48px;
  padding: 0 ${({ theme }) => theme.layout.space.lg};
  border: 1px solid;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
  font-weight: 700;
  transition: transform 0.1s, opacity 0.15s, background 0.3s, color 0.3s;
  ${({ $variant = 'primary' }) => variants[$variant]}

  &:active:not(:disabled) {
    transform: scale(0.97);
  }

  &:disabled {
    cursor: default;
    opacity: 0.6;
  }
`

export default Button
