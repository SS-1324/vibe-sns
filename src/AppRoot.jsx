import App from './App.jsx'
import AppThemeProvider from './themes/AppThemeProvider.jsx'

// SNS 앱 전체 (로그인해서 쓰는 화면)
function AppRoot() {
  return (
    <AppThemeProvider>
      <App />
    </AppThemeProvider>
  )
}

export default AppRoot
