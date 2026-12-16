import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { upgradePlan } from '../api/myThemes.js'
import { getPlans } from '../api/plans.js'
import BackBar from '../components/BackBar.jsx'
import Button from '../components/Button.jsx'
import ExampleTag from '../components/ExampleTag.jsx'
import Icon from '../components/Icon.jsx'
import { usePlanStore } from '../store/usePlanStore.js'

// S16 결제(가짜): 요금(예시값), 결제 수단 고르기(이름만), "결제하기" → 완료 화면
// 카드 번호 등 결제 정보는 입력받지 않는다.
const METHODS = [
  { id: 'card', label: '신용·체크카드' },
  { id: 'easy', label: '간편결제' },
  { id: 'phone', label: '휴대폰 결제' },
]

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.md};
  padding-bottom: ${({ theme }) => theme.layout.space.xl};

  h1 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
  }

  h2 {
    margin: 0 0 ${({ theme }) => theme.layout.space.sm};
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }
`

const Summary = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`

const Row = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.sm};

  span {
    color: ${({ theme }) => theme.colors.subText};
  }

  strong {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
`

const Total = styled(Row)`
  padding-top: ${({ theme }) => theme.layout.space.sm};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  strong {
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }
`

const Methods = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const Method = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  min-height: 52px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border: 2px solid ${({ $checked, theme }) => ($checked ? theme.colors.point : theme.colors.border)};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
  font-weight: 700;
  text-align: left;

  i {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border: 2px solid ${({ $checked, theme }) => ($checked ? theme.colors.point : theme.colors.border)};
    border-radius: 50%;
  }

  i::after {
    content: '';
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${({ $checked, theme }) => ($checked ? theme.colors.point : 'transparent')};
  }
`

const Notice = styled.p`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.sm};
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  svg {
    flex-shrink: 0;
    color: ${({ theme }) => theme.colors.point};
  }
`

const Done = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.xl} ${({ theme }) => theme.layout.space.md};
  text-align: center;

  b {
    font-size: 3rem;
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: ${({ theme }) => theme.layout.space.md};
    border-radius: ${({ theme }) => theme.layout.radius.md};
    background: ${({ theme }) => theme.colors.surface};
    list-style: none;
    text-align: left;
  }

  li {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  li svg {
    color: ${({ theme }) => theme.colors.point};
  }
`

const DoneActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  width: 100%;
  max-width: 360px;
`

const won = (n) => `${n.toLocaleString('ko-KR')}원`

function Checkout() {
  const navigate = useNavigate()
  const plan = usePlanStore((s) => s.plan)
  const [data, setData] = useState(null)
  const [method, setMethod] = useState('card')
  const [done, setDone] = useState(false)

  useEffect(() => {
    let ignore = false
    getPlans().then((d) => {
      if (!ignore) setData(d)
    })
    return () => {
      ignore = true
    }
  }, [])

  const premium = data?.plans.find((p) => p.id === 'premium')

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // 가짜 결제: 돈은 오가지 않고, 서버 로그인이면 결제 기록만 남는다
  const pay = async () => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await upgradePlan(method)
      setDone(true)
    } catch (err) {
      setError(err.fieldErrors?.method ?? err.message)
    }
    setBusy(false)
  }

  if (done) {
    return (
      <Page>
        <Done role="status">
          <b>🎉</b>
          <h1>프리미엄이 시작됐어요</h1>
          <p>
            이제 이런 것들을 할 수 있어요. {data?.isExample && <ExampleTag />}
          </p>
          <ul>
            {data?.compare.slice(0, 3).map((row) => (
              <li key={row.label}>
                <Icon name="check" size={16} />
                {row.label}: {row.premium}
              </li>
            ))}
          </ul>
          <DoneActions>
            <Button type="button" onClick={() => navigate('/sites/new', { replace: true })}>
              템플릿 고르러 가기
            </Button>
            <Button type="button" $variant="secondary" onClick={() => navigate('/sites', { replace: true })}>
              내 웹으로
            </Button>
          </DoneActions>
        </Done>
      </Page>
    )
  }

  if (plan === 'premium') {
    return (
      <>
        <BackBar title="결제" fallback="/premium" />
        <Page>
          <Notice>
            <Icon name="check" size={18} />
            이미 프리미엄을 사용하고 있어요.
          </Notice>
          <Link to="/sites">내 웹으로</Link>
        </Page>
      </>
    )
  }

  return (
    <>
      <BackBar title="결제" fallback="/premium" />
      <Page>
        <h1>프리미엄 결제</h1>

        <Summary aria-label="결제 내용">
          <Row>
            <span>상품</span>
            <strong>vibe-sns 프리미엄</strong>
          </Row>
          <Row>
            <span>기간</span>
            <strong>1개월 (매월 자동 갱신)</strong>
          </Row>
          <Total>
            <span>결제 금액</span>
            <strong>
              {premium ? `${won(premium.price)}` : '…'}
              {data?.isExample && <ExampleTag />}
            </strong>
          </Total>
        </Summary>

        <section>
          <h2>결제 수단</h2>
          <Methods role="radiogroup" aria-label="결제 수단">
            {METHODS.map((m) => (
              <Method
                key={m.id}
                type="button"
                role="radio"
                aria-checked={method === m.id}
                $checked={method === m.id}
                onClick={() => setMethod(m.id)}
              >
                <i />
                {m.label}
              </Method>
            ))}
          </Methods>
        </section>

        <Notice>
          <Icon name="shield" size={18} />
          발표용 프로토타입이라 카드 번호 같은 결제 정보는 받지 않고, 실제 결제도 이루어지지 않아요.
        </Notice>

        {error && <Notice role="alert">{error}</Notice>}
        <Button type="button" onClick={pay} disabled={!premium || busy}>
          {busy ? '결제하는 중…' : premium ? `${won(premium.price)} 결제하기` : '결제하기'}
        </Button>
      </Page>
    </>
  )
}

export default Checkout
