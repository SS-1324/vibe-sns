import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ThemeProvider } from 'styled-components'
import App from './App.jsx'
import GlobalStyle from './themes/GlobalStyle.js'
import { buildTheme, defaultTheme } from './themes/defaultTheme.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={buildTheme(defaultTheme)}>
      <GlobalStyle />
      <App />
    </ThemeProvider>
  </StrictMode>,
)
