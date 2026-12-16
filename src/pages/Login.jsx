import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getDemoUser } from '../api/users.js'
import { Again, Field, Form, Head, Notice, Screen } from '../components/authStyles.js'
import Button from '../components/Button.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S2 로그인: 입력칸은 형식만. "로그인"을 누르면 데모 계정으로 들어간다.
// 비밀번호는 어디에도 저장하지 않는다 (입력칸 상태로만 잠깐 있음).

function Login() {
  const navigate = useNavigate()
  const joined = useLocation().state?.joined // 회원가입을 마치고 왔으면 그 아이디
  const login = useAuthStore((s) => s.login)
  const [userId, setUserId] = useState(joined ?? '')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    const demo = await getDemoUser()
    login(demo) // 데모 계정 정보만 저장 (입력한 값은 쓰지 않음)
    navigate('/', { replace: true })
  }

  return (
    <Screen>
      <Head>
        <strong>vibe-sns</strong>
        <p>짧게 말하고, 크게 보여 준다.</p>
      </Head>

      {joined && <Notice role="status">가입했어요. @{joined}로 로그인해 주세요.</Notice>}

      <Form onSubmit={onSubmit}>
        <Field>
          아이디
          <input
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            placeholder="아이디"
            autoComplete="off"
          />
        </Field>
        <Field>
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            autoComplete="off"
          />
        </Field>
        <Button type="submit" disabled={busy} style={{ marginTop: 8 }}>
          {busy ? '들어가는 중…' : '로그인'}
        </Button>
      </Form>

      <Notice>
        발표용 데모예요. 아무것도 입력하지 않아도 <b>데모 계정(@haneul)</b>으로 들어가요.
        입력한 비밀번호는 저장하지 않아요.
      </Notice>

      <Again to="/signup">처음이에요 · 회원가입</Again>
      <Again to="/welcome">서비스 소개 다시 보기</Again>
    </Screen>
  )
}

export default Login
