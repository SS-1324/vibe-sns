import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { getPolicy } from '../../api/support.js'
import BackBar from '../../components/BackBar.jsx'
import { Group } from '../../components/settingsStyles.js'

// S27 약관 및 정책: 이용약관 | 개인정보 처리방침. 시연용 예시 문서임을 눈에 띄게 표시한다.
const TABS = [
  { id: 'terms', label: '이용약관' },
  { id: 'privacy', label: '개인정보 처리방침' },
]

const Tabs = styled.div`
  display: flex;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const Tab = styled.button`
  flex: 1;
  min-height: 44px;
  border: 0;
  border-bottom: 3px solid ${({ $on, theme }) => ($on ? theme.colors.point : 'transparent')};
  background: transparent;
  color: ${({ $on, theme }) => ($on ? theme.colors.text : theme.colors.subText)};
  font: inherit;
  font-weight: 700;
`

const Banner = styled.p`
  margin: ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md} 0;
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border: 1px dashed ${({ theme }) => theme.colors.point};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  color: ${({ theme }) => theme.colors.point};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const Doc = styled.article`
  h2 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  h3 {
    margin: ${({ theme }) => theme.layout.space.md} 0 ${({ theme }) => theme.layout.space.xs};
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }

  p {
    margin: 0;
    line-height: 1.7;
  }

  small {
    color: ${({ theme }) => theme.colors.subText};
  }
`

// 로그인 후에는 설정에서(/settings/terms), 가입 전에는 /terms로 연다
function SettingsTerms({ fallback = '/settings' }) {
  const [params, setParams] = useSearchParams()
  const kind = params.get('doc') === 'privacy' ? 'privacy' : 'terms'
  const [result, setResult] = useState({ key: null, doc: null })

  useEffect(() => {
    let ignore = false
    getPolicy(kind).then((doc) => {
      if (!ignore) setResult({ key: kind, doc })
    })
    return () => {
      ignore = true
    }
  }, [kind])

  const doc = result.key === kind ? result.doc : null

  return (
    <>
      <BackBar title="약관 및 정책" fallback={fallback} />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>약관 및 정책</h1>
      <Tabs role="tablist" aria-label="문서 종류">
        {TABS.map((t) => (
          <Tab
            key={t.id}
            type="button"
            role="tab"
            aria-selected={kind === t.id}
            $on={kind === t.id}
            onClick={() => setParams(t.id === 'terms' ? {} : { doc: t.id }, { replace: true })}
          >
            {t.label}
          </Tab>
        ))}
      </Tabs>
      <Banner>예시 문서 · 시연용으로 쓴 글이며 실제 약관이 아니에요.</Banner>
      {doc && (
        <Group as={Doc}>
          <h2>{doc.title}</h2>
          <small>시행일 {doc.updatedAt} (예시)</small>
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h3>{s.heading}</h3>
              <p>{s.body}</p>
            </section>
          ))}
        </Group>
      )}
    </>
  )
}

export default SettingsTerms
