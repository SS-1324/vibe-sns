import { useEffect, useState, useSyncExternalStore } from 'react'
import { createGlobalStyle, styled, ThemeProvider } from 'styled-components'
import { getPage } from './api/pages.js'
import SitePage from './components/SitePage.jsx'
import { buildTheme, defaultTheme } from './themes/defaultTheme.js'
import GlobalStyle from './themes/GlobalStyle.js'

// 방문자가 보는 개인 웹페이지 (/w/아이디). 로그인도 SNS 화면도 필요 없어서, main.jsx가 앱 대신 이 파일만 받게 한다.
const theme = buildTheme(defaultTheme)
const WIDE = window.matchMedia('(min-width: 720px)')
const onWideChange = (notify) => {
  WIDE.addEventListener('change', notify)
  return () => WIDE.removeEventListener('change', notify)
}

const FullHeight = createGlobalStyle`
  html, body, #root { height: 100%; }
`

const Notice = styled.main`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 96px 24px;
  text-align: center;

  h1 {
    margin: 0;
    font-size: 1.25rem;
  }

  p {
    margin: 0;
    color: ${({ theme: t }) => t.colors.subText};
  }

  a,
  button {
    padding: 12px 20px;
    border: 1px solid ${({ theme: t }) => t.colors.border};
    border-radius: 999px;
    background: transparent;
    color: ${({ theme: t }) => t.colors.point};
    font-weight: 700;
  }
`

const Home = styled.a`
  text-decoration: underline;
`

function addressOf(path) {
  try {
    return decodeURIComponent(path.slice('/w/'.length).replace(/\/$/, ''))
  } catch {
    return ''
  }
}

function PublicPage() {
  const [address] = useState(() => addressOf(window.location.pathname))
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null) // { page } | { failed }
  const wide = useSyncExternalStore(onWideChange, () => WIDE.matches)

  useEffect(() => {
    let ignore = false
    Promise.resolve(address && getPage(address))
      .then((page) => {
        if (ignore) return
        if (page) document.title = `${page.site.title} · vibe-sns`
        setResult({ page: page || null })
      })
      .catch(() => {
        if (!ignore) setResult({ failed: true })
      })
    return () => {
      ignore = true
    }
  }, [address, attempt])

  if (!result) return <Notice role="status">불러오는 중…</Notice>
  if (result.failed) {
    return (
      <Notice>
        <h1>페이지를 불러오지 못했어요</h1>
        <p>잠시 후 다시 시도해 주세요.</p>
        <button
          type="button"
          onClick={() => {
            setResult(null)
            setAttempt(attempt + 1)
          }}
        >
          다시 시도
        </button>
      </Notice>
    )
  }
  if (!result.page) {
    return (
      <Notice>
        <h1>페이지를 찾을 수 없어요</h1>
        <p>주소가 바뀌었거나, 아직 공개하지 않은 페이지예요.</p>
        <a href="/">vibe-sns로 가기</a>
      </Notice>
    )
  }
  const { site, owner, posts } = result.page
  return (
    <SitePage
      site={site}
      posts={posts}
      wide={wide}
      footer={
        <>
          {owner.name} (@{owner.handle}) · <Home href="/">vibe-sns로 만든 페이지</Home>
        </>
      }
    />
  )
}

function PublicApp() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <FullHeight />
      <PublicPage />
    </ThemeProvider>
  )
}

export default PublicApp
