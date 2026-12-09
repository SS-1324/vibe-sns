import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { INQUIRY_TYPES, checkInquiry, getFaq } from '../../api/support.js'
import BackBar from '../../components/BackBar.jsx'
import { Field, Group, Notice, Primary } from '../../components/settingsStyles.js'

// S26 고객센터: 자주 묻는 질문(펼치기), 1:1 문의(형식만 검사, 실제로 보내지 않음)
const Faq = styled.details`
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  summary {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.layout.space.sm};
    min-height: 52px;
    font-weight: 700;
    cursor: pointer;
    list-style: none;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::after {
    content: '+';
    margin-left: auto;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  &[open] summary::after {
    content: '−';
  }

  summary em {
    flex-shrink: 0;
    padding: 1px 8px;
    border-radius: ${({ theme }) => theme.layout.radius.sm};
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-style: normal;
  }

  p {
    margin: 0 0 ${({ theme }) => theme.layout.space.md};
    color: ${({ theme }) => theme.colors.subText};
    line-height: 1.7;
  }
`

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const EMPTY = { type: '', email: '', content: '' }

function SettingsHelp() {
  const [faq, setFaq] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [result, setResult] = useState(null)

  useEffect(() => {
    getFaq().then(setFaq)
  }, [])

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    setResult(null)
  }

  const submit = (e) => {
    e.preventDefault()
    const error = checkInquiry(form)
    if (error) return setResult({ ok: false, text: error })
    // 서버가 생기기 전이라 보내지 않고, 입력값도 남기지 않는다
    setForm(EMPTY)
    setResult({ ok: true, text: '형식이 맞아요. 시연용이라 문의는 실제로 보내지 않았어요.' })
  }

  return (
    <>
      <BackBar title="고객센터" fallback="/settings" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>고객센터</h1>
      <Group aria-label="자주 묻는 질문">
        <h2>자주 묻는 질문</h2>
        <div>
          {faq?.map((f) => (
            <Faq key={f.id}>
              <summary>
                <em>{f.category}</em>
                {f.question}
              </summary>
              <p>{f.answer}</p>
            </Faq>
          ))}
        </div>
      </Group>
      <Group aria-label="1:1 문의">
        <h2>1:1 문의</h2>
        <Form onSubmit={submit} noValidate>
          <Field>
            문의 종류
            <select value={form.type} onChange={set('type')}>
              <option value="">골라 주세요</option>
              {INQUIRY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field>
            답변 받을 이메일
            <input type="email" autoComplete="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field>
            문의 내용
            <textarea value={form.content} maxLength={1000} onChange={set('content')} />
            <small>{form.content.length}/1000자 · 10자 이상</small>
          </Field>
          {result && <Notice $ok={result.ok}>{result.text}</Notice>}
          <Primary type="submit">문의 보내기</Primary>
        </Form>
      </Group>
    </>
  )
}

export default SettingsHelp
