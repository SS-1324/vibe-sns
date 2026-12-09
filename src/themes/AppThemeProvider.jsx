import { useMemo } from 'react'
import { ThemeProvider } from 'styled-components'
import { useThemeStore } from '../store/useThemeStore.js'
import { scaleOf, useSettingsStore } from '../store/useSettingsStore.js'
import GlobalStyle from './GlobalStyle.js'
import { buildTheme, defaultTheme } from './defaultTheme.js'
import { sanitizeDesign } from './sanitizeDesign.js'

// 앱 전체에 테마를 입힌다. 우선순위: 미리보기 → 적용한 테마 → 기본 테마.
// store 값이 바뀌면 ThemeProvider가 다시 그려져서, 피드·메뉴·버튼이 한 번에 바뀐다.
function AppThemeProvider({ children }) {
  const previewDesign = useThemeStore((s) => s.previewDesign)
  const appliedDesign = useThemeStore((s) => s.appliedDesign)
  const fontSize = useSettingsStore((s) => s.fontSize)
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)

  const theme = useMemo(
    () =>
      buildTheme(sanitizeDesign(previewDesign ?? appliedDesign ?? defaultTheme), {
        fontScale: scaleOf(fontSize),
        reduceMotion,
      }),
    [previewDesign, appliedDesign, fontSize, reduceMotion],
  )

  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      {children}
    </ThemeProvider>
  )
}

export default AppThemeProvider
