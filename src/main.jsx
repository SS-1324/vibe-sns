import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// 개인 웹페이지(/w/아이디)의 방문자는 SNS 앱 전체를 받지 않고 페이지에 필요한 파일만 받는다.
const load = window.location.pathname.startsWith('/w/') ? import('./PublicApp.jsx') : import('./AppRoot.jsx')

load.then(({ default: Root }) => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Root />
    </StrictMode>,
  )
})
