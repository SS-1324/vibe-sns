import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { checkHandleFormat, checkPasswordFormat, HANDLE_RULE, PASSWORD_RULE } from '../api/account.js'
import { checkHandleAvailable, signupAndSignIn } from '../api/auth.js'
import { Again, Field, FieldError, FieldHint, Form, Head, Notice, Screen } from '../components/authStyles.js'
import Button from '../components/Button.jsx'

// S28 회원가입: 아이디 · 이름 · 비밀번호. 화면에서 형식을 먼저 보고, 서버가 같은 규칙으로 다시 검사한다.
// 비밀번호는 서버로만 보내고 브라우저 어디에도 저장하지 않는다 (가입이 끝나면 입력칸 상태도 비운다).

const Agree = styled.label`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.layout.space.sm};
  margin-top: ${({ theme }) => theme.layout.space.sm};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  line-height: 1.5;

  input {
    width: 20px;
    height: 20px;
    margin: 0;
    flex: none;
    accent-color: ${({ theme }) => theme.colors.point};
  }

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

function Signup() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ handle: '', name: '', password: '', confirm: '', agreeTerms: false })
  const [errors, setErrors] = useState({})
  const [handleCheck, setHandleCheck] = useState(null) // { handle, available, message }
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const update = (key) => (e) => {
    setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
    setErrors({ ...errors, [key]: undefined })
  }

  // 아이디 칸을 벗어나면 형식 → 서버 중복 확인
  const onHandleBlur = async () => {
    const handle = form.handle.trim()
    if (!handle) return
    const formatError = checkHandleFormat(handle)
    if (formatError) {
      setErrors((prev) => ({ ...prev, handle: formatError }))
      return
    }
    try {
      const result = await checkHandleAvailable(handle)
      setHandleCheck({ handle, ...result })
    } catch (error) {
      setNotice(error.message)
    }
  }

  const validate = () => {
    const next = {}
    const handleError = checkHandleFormat(form.handle.trim())
    if (handleError) next.handle = handleError
    if (!form.name.trim()) next.name = '이름을 입력해 주세요.'
    else if (form.name.trim().length > 30) next.name = '이름은 30자까지 쓸 수 있어요.'
    const passwordError = checkPasswordFormat(form.password)
    if (passwordError) next.password = passwordError
    else if (form.password !== form.confirm) next.confirm = '비밀번호가 서로 달라요.'
    if (!form.agreeTerms) next.agreeTerms = '약관에 동의해 주세요.'
    return next
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setNotice('')
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setBusy(true)
    try {
      await signupAndSignIn({
        handle: form.handle.trim(),
        name: form.name.trim(),
        password: form.password,
        agreeTerms: form.agreeTerms,
      })
      navigate('/', { replace: true, state: { toast: '가입을 환영해요!' } })
    } catch (error) {
      // 가입은 됐는데 로그인만 실패한 경우(드묾): 로그인 화면에서 다시 하도록 안내
      if (error.code === 'LOGIN_FAILED' || error.code === 'ACCOUNT_LOCKED') {
        navigate('/login', { replace: true, state: { joined: form.handle.trim() } })
        return
      }
      const fieldErrors = error.fieldErrors ?? {}
      setErrors(fieldErrors)
      // 항목 아래에 이미 안내가 있으면 같은 문구를 아래에 또 보여 주지 않는다
      if (Object.keys(fieldErrors).length === 0) setNotice(error.message)
      setBusy(false)
    }
  }

  const handleStatus =
    handleCheck && handleCheck.handle === form.handle.trim() && !errors.handle ? handleCheck : null

  return (
    <Screen>
      <Head>
        <strong>vibe-sns</strong>
        <h1 style={{ margin: '8px 0 0', fontSize: '1.25rem' }}>회원가입</h1>
      </Head>

      <Form onSubmit={onSubmit} noValidate>
        <Field>
          아이디
          <input
            value={form.handle}
            onChange={update('handle')}
            onBlur={onHandleBlur}
            placeholder="예: my-vibe"
            autoComplete="username"
            autoCapitalize="none"
            maxLength={20}
            aria-invalid={Boolean(errors.handle)}
          />
          {errors.handle ? (
            <FieldError>{errors.handle}</FieldError>
          ) : handleStatus ? (
            handleStatus.available ? (
              <FieldHint>{handleStatus.message}</FieldHint>
            ) : (
              <FieldError>{handleStatus.message}</FieldError>
            )
          ) : (
            <FieldHint>{HANDLE_RULE}</FieldHint>
          )}
        </Field>
        <Field>
          이름
          <input
            value={form.name}
            onChange={update('name')}
            placeholder="화면에 보일 이름"
            maxLength={30}
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <FieldError>{errors.name}</FieldError>}
        </Field>
        <Field>
          비밀번호
          <input
            type="password"
            value={form.password}
            onChange={update('password')}
            autoComplete="new-password"
            maxLength={64}
            aria-invalid={Boolean(errors.password)}
          />
          {errors.password ? <FieldError>{errors.password}</FieldError> : <FieldHint>{PASSWORD_RULE}</FieldHint>}
        </Field>
        <Field>
          비밀번호 확인
          <input
            type="password"
            value={form.confirm}
            onChange={update('confirm')}
            autoComplete="new-password"
            maxLength={64}
            aria-invalid={Boolean(errors.confirm)}
          />
          {errors.confirm && <FieldError>{errors.confirm}</FieldError>}
        </Field>
        <Agree>
          <input
            type="checkbox"
            checked={form.agreeTerms}
            onChange={update('agreeTerms')}
            aria-invalid={Boolean(errors.agreeTerms)}
          />
          <span>
            <a href="/terms" target="_blank" rel="noopener">
              이용약관
            </a>
            과{' '}
            <a href="/terms?doc=privacy" target="_blank" rel="noopener">
              개인정보 처리방침
            </a>
            에 동의해요 (필수)
          </span>
        </Agree>
        {errors.agreeTerms && <FieldError>{errors.agreeTerms}</FieldError>}
        <Button type="submit" disabled={busy} style={{ marginTop: 8 }}>
          {busy ? '가입하는 중…' : '가입하기'}
        </Button>
      </Form>

      {notice && <Notice role="alert">{notice}</Notice>}

      <Again to="/login">이미 계정이 있어요 · 로그인</Again>
    </Screen>
  )
}

export default Signup
