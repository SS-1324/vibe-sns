import { createGlobalStyle } from 'styled-components'

// 앱 전체 기본 스타일. 색·폰트는 모두 theme에서 가져온다.
const GlobalStyle = createGlobalStyle`
  *, *::before, *::after {
    box-sizing: border-box;
  }

  html, body, #root {
    margin: 0;
    min-height: 100%;
  }

  body {
    background-color: ${({ theme }) => theme.colors.background};
    background-image: ${({ theme }) =>
      theme.background.image ? `url(${theme.background.image})` : 'none'};
    background-repeat: repeat; /* 테마 배경은 작은 무늬 타일 → 원래 크기로 반복 */
    background-attachment: fixed;
    color: ${({ theme }) => theme.colors.text};
    font-family: ${({ theme }) => theme.font.family};
    font-size: ${({ theme }) => theme.layout.fontSize.md};
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
    transition: background-color 0.3s, color 0.3s;
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  button {
    font: inherit;
    cursor: pointer;
  }

  img {
    max-width: 100%;
    display: block;
  }
`

export default GlobalStyle
