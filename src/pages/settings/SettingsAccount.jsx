import { useState } from 'react'
import styled from 'styled-components'
import {
  HANDLE_RULE,
  PASSWORD_RULE,
  checkHandleFormat,
  checkPasswordFormat,
  isHandleTaken,
} from '../../api/account.js'
import { changeMyHandle, changeMyPassword, withdrawMe } from '../../api/members.js'
import { toSiteUrl } from '../../api/sites.js'
import { handleOf } from '../../api/users.js'
import BackBar from '../../components/BackBar.jsx'
import BottomSheet from '../../components/BottomSheet.jsx'
import { Field, Group, Notice, Primary } from '../../components/settingsStyles.js'
import { useAuthStore } from '../../store/useAuthStore.js'
import { useSiteStore } from '../../store/useSiteStore.js'

// S23 계정: 아이디 변경(사이트 주소도 함께), 비밀번호 변경, 탈퇴(확인 2단계)
// 서버 로그인이면 서버에서 처리하고, 데모 둘러보기면 예전처럼 형식만 검사한다 (비밀번호는 저장하지 않음).
const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const Prefix = styled.span`
  display: flex;
  align-items: center;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.background};

  b {
    padding-left: ${({ theme }) => theme.layout.space.md};
    color: ${({ theme }) => theme.colors.subText};
  }

  && input {
    flex: 1;
    min-width: 0;
    padding-left: 2px;
    border: 0;
    outline: none;
  }
`

const Row = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.sm};

  > button {
    flex: 1;
  }
`

const Ghost = styled.button`
  min-height: 46px;
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-weight: 700;
`

const Bullets = styled.ul`
  margin: 0;
  padding-left: 1.2em;
  line-height: 1.7;
`

// 이 브라우저에 저장된 vibe-sns 데이터 전부 (로그인·테마·글·사이트·팔로우·DM·설정 …)
function clearMyData() {
  Object.keys(localStorage)
    .filter((key) => key.startsWith('vibe-sns'))
    .forEach((key) => localStorage.removeItem(key))
}

function HandleForm() {
  const me = useAuthStore((s) => s.user)
  const mode = useAuthStore((s) => s.mode)
  const changeHandle = useAuthStore((s) => s.changeHandle)
  const renameSubdomains = useSiteStore((s) => s.renameSubdomains)
  const current = handleOf(me)
  const [value, setValue] = useState(current)
  const [result, setResult] = useState(null) // { ok, text }
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const next = value.trim()
    const formatError = checkHandleFormat(next)
    if (formatError) return setResult({ ok: false, text: formatError })
    if (next === current) return setResult({ ok: false, text: '지금 쓰는 아이디와 같아요.' })
    setBusy(true)
    if (mode === 'server') {
      try {
        await changeMyHandle(next)
      } catch (error) {
        setBusy(false)
        return setResult({ ok: false, text: error.fieldErrors?.handle ?? error.message })
      }
    } else if (await isHandleTaken(next, me.id)) {
      setBusy(false)
      return setResult({ ok: false, text: `@${next}은(는) 이미 다른 사람이 쓰고 있어요.` })
    }
    setBusy(false)
    changeHandle(next)
    renameSubdomains(current, next)
    setResult({ ok: true, text: `@${next}(으)로 바꿨어요. 내 사이트 주소도 ${toSiteUrl(next)}(으)로 바뀌었어요.` })
  }

  return (
    <Form onSubmit={submit} noValidate>
      <Field>
        아이디
        <Prefix>
          <b aria-hidden="true">@</b>
          <input
            value={value}
            autoCapitalize="none"
            autoComplete="username"
            spellCheck={false}
            maxLength={20}
            aria-describedby="handle-rule"
            onChange={(e) => {
              setValue(e.target.value.toLowerCase())
              setResult(null)
            }}
          />
        </Prefix>
        <small id="handle-rule">
          {HANDLE_RULE}. 사이트 주소: {toSiteUrl(value.trim() || current)}
        </small>
      </Field>
      {result && <Notice $ok={result.ok}>{result.text}</Notice>}
      <Primary type="submit" disabled={busy}>
        {busy ? '확인하는 중…' : '아이디 바꾸기'}
      </Primary>
    </Form>
  )
}

// 비밀번호는 이 화면의 입력칸에만 잠깐 있고, 처리 후 바로 비운다. 서버 로그인이면 서버로만 보낸다.
function PasswordForm() {
  const mode = useAuthStore((s) => s.mode)
  const setSession = useAuthStore((s) => s.setSession)
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    setResult(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.current) return setResult({ ok: false, text: '지금 비밀번호를 입력해 주세요.' })
    const formatError = checkPasswordFormat(form.next)
    if (formatError) return setResult({ ok: false, text: formatError })
    if (form.next === form.current) return setResult({ ok: false, text: '지금 비밀번호와 다른 비밀번호를 입력해 주세요.' })
    if (form.next !== form.confirm) return setResult({ ok: false, text: '새 비밀번호 확인이 일치하지 않아요.' })
    if (mode !== 'server') {
      setForm({ current: '', next: '', confirm: '' })
      return setResult({ ok: true, text: '형식이 맞아요. 데모 둘러보기라 비밀번호는 저장하지 않았어요.' })
    }
    setBusy(true)
    try {
      setSession(await changeMyPassword(form.current, form.next))
      setForm({ current: '', next: '', confirm: '' })
      setResult({ ok: true, text: '비밀번호를 바꿨어요. 다른 기기의 로그인은 모두 끝났어요.' })
    } catch (error) {
      const fields = error.fieldErrors ?? {}
      setForm({ ...form, current: '' })
      setResult({ ok: false, text: fields.currentPassword ?? fields.newPassword ?? error.message })
    }
    setBusy(false)
  }

  return (
    <Form onSubmit={submit} noValidate>
      <Field>
        지금 비밀번호
        <input type="password" autoComplete="current-password" value={form.current} onChange={set('current')} />
      </Field>
      <Field>
        새 비밀번호
        <input
          type="password"
          autoComplete="new-password"
          value={form.next}
          maxLength={64}
          aria-describedby="pw-rule"
          onChange={set('next')}
        />
        <small id="pw-rule">{PASSWORD_RULE}</small>
      </Field>
      <Field>
        새 비밀번호 확인
        <input type="password" autoComplete="new-password" value={form.confirm} maxLength={64} onChange={set('confirm')} />
      </Field>
      {result && <Notice $ok={result.ok}>{result.text}</Notice>}
      <Primary type="submit" disabled={busy}>
        {busy ? '바꾸는 중…' : '비밀번호 바꾸기'}
      </Primary>
    </Form>
  )
}

function Withdraw() {
  const mode = useAuthStore((s) => s.mode)
  const clear = useAuthStore((s) => s.clear)
  const [step, setStep] = useState(0) // 0: 닫힘, 1: 안내, 2: 마지막 확인
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const close = () => {
    setStep(0)
    setPassword('')
    setError('')
  }

  const finish = async () => {
    if (mode === 'server') {
      if (!password) return setError('비밀번호를 입력해 주세요.')
      setBusy(true)
      try {
        await withdrawMe(password)
      } catch (err) {
        setBusy(false)
        setPassword('')
        return setError(err.fieldErrors?.password ?? err.message)
      }
    }
    clear()
    clearMyData()
    // 화면에 남은 상태까지 모두 비우려고 새로 불러온다
    window.location.replace('/welcome')
  }

  return (
    <>
      <Ghost type="button" onClick={() => setStep(1)}>
        탈퇴하기
      </Ghost>
      {step === 1 && (
        <BottomSheet label="탈퇴 안내" onClose={close}>
          <h2>탈퇴하면 이렇게 돼요</h2>
          <Bullets>
            <li>이 브라우저에 저장된 내 글·리포스트·사이트·받은 테마·DM·설정이 모두 지워져요.</li>
            <li>지운 데이터는 되돌릴 수 없어요.</li>
            {mode === 'server' ? (
              <li>서버의 계정도 탈퇴 처리돼요. 같은 아이디 · 비밀번호로 다시 로그인할 수 없어요.</li>
            ) : (
              <li>데모 둘러보기라 서버의 계정은 없어요.</li>
            )}
          </Bullets>
          <Row>
            <Ghost type="button" onClick={close}>
              취소
            </Ghost>
            <Primary type="button" onClick={() => setStep(2)}>
              계속
            </Primary>
          </Row>
        </BottomSheet>
      )}
      {step === 2 && (
        <BottomSheet label="탈퇴 마지막 확인" onClose={close}>
          <h2>정말 탈퇴할까요?</h2>
          <p>이 단계 다음에는 되돌릴 수 없어요.</p>
          {mode === 'server' && (
            <Field>
              비밀번호 확인
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
              />
            </Field>
          )}
          {error && <Notice $ok={false}>{error}</Notice>}
          <Row>
            <Ghost type="button" onClick={close}>
              그만두기
            </Ghost>
            <Primary
              type="button"
              $danger
              disabled={busy}
              onClick={finish}
            >
              {busy ? '처리하는 중…' : '탈퇴하기'}
            </Primary>
          </Row>
        </BottomSheet>
      )}
    </>
  )
}

function SettingsAccount() {
  return (
    <>
      <BackBar title="계정" fallback="/settings" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>계정 설정</h1>
      <Group aria-label="아이디 변경">
        <h2>아이디 변경</h2>
        <HandleForm />
      </Group>
      <Group aria-label="비밀번호 변경">
        <h2>비밀번호 변경</h2>
        <PasswordForm />
      </Group>
      <Group aria-label="탈퇴">
        <h2>탈퇴</h2>
        <p>탈퇴하면 이 브라우저에 저장된 내 데이터가 모두 지워져요.</p>
        <Withdraw />
      </Group>
    </>
  )
}

export default SettingsAccount
