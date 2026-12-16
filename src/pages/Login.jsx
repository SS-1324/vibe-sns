import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { signIn } from '../api/auth.js'
import { getDemoUser } from '../api/users.js'
import { Again, Field, Form, Head, Notice, Screen } from '../components/authStyles.js'
import Button from '../components/Button.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S2 로그인: 서버에서 아이디 · 비밀번호를 확인한다.
// 비밀번호는 서버로만 보내고 저장하지 않는다 (시도가 끝나면 입력칸도 비운다).
// "데모로 둘러보기"는 서버 없이 예시 계정으로 들어간다 (시연 방법은 T41에서 정한다).

function Login() {
  const navigate = useNavigate()
  const joined = useLocation().state?.joined // 회원가입을 마치고 왔으면 그 아이디
  const loginDemo = useAuthStore((s) => s.loginDemo)
  const [handle, setHandle] = useState(joined ?? '')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!handle.trim() || !password) return setError('아이디와 비밀번호를 입력해 주세요.')
    setBusy(true)
    setError('')
    try {
      await signIn(handle.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setPassword('')
      setBusy(false)
    }
  }

  const onDemo = async () => {
    loginDemo(await getDemoUser())
    navigate('/', { replace: true })
  }

  return (
    <Screen>
      <Head>
        <strong>vibe-sns</strong>
        <p>짧게 말하고, 크게 보여 준다.</p>
      </Head>

      {joined && !error && <Notice role="status">가입했어요. @{joined}로 로그인해 주세요.</Notice>}

      <Form onSubmit={onSubmit} noValidate>
        <Field>
          아이디
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase())}
            placeholder="아이디"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        <Field>
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            autoComplete="current-password"
          />
        </Field>
        {error && <Notice role="alert">{error}</Notice>}
        <Button type="submit" disabled={busy} style={{ marginTop: 8 }}>
          {busy ? '확인하는 중…' : '로그인'}
        </Button>
        <Button type="button" $variant="secondary" onClick={onDemo}>
          서버 없이 데모로 둘러보기
        </Button>
      </Form>

      <Notice>
        데모로 둘러보면 예시 계정(@haneul)으로 들어가요. 데모에서 쓴 글 · 설정은 이 브라우저에만 저장돼요.
      </Notice>

      <Again to="/signup">처음이에요 · 회원가입</Again>
      <Again to="/welcome">서비스 소개 다시 보기</Again>
    </Screen>
  )
}

export default Login
