import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getDemoUser } from '../api/users.js'
import Button from '../components/Button.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S2 로그인: 입력칸은 형식만. "로그인"을 누르면 데모 계정으로 들어간다.
// 비밀번호는 어디에도 저장하지 않는다 (입력칸 상태로만 잠깐 있음).

const Screen = styled.div`
  min-height: 100vh;
  max-width: 430px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md};
`

const Head = styled.div`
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

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const Field = styled.label`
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

const Notice = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  line-height: 1.6;
`

const Again = styled(Link)`
  align-self: center;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-decoration: underline;
`

function Login() {
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)
  const [userId, setUserId] = useState('')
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

      <Again to="/welcome">서비스 소개 다시 보기</Again>
    </Screen>
  )
}

export default Login
