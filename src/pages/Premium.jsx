import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { downgradePlan } from '../api/myThemes.js'
import { getPlans } from '../api/plans.js'
import BackBar from '../components/BackBar.jsx'
import Button from '../components/Button.jsx'
import ExampleTag from '../components/ExampleTag.jsx'
import Icon from '../components/Icon.jsx'
import { usePlanStore } from '../store/usePlanStore.js'

// S15 프리미엄 안내: 무료 / 프리미엄 비교표(예시값), "프리미엄 시작" → 결제
const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.md};
  padding-bottom: ${({ theme }) => theme.layout.space.xl};
`

const Hero = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.lg};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: linear-gradient(135deg, ${({ theme }) => theme.colors.point}, #f08a5d);
  color: #ffffff;

  h1 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
    line-height: 1.3;
  }

  p {
    margin: 0;
    opacity: 0.92;
  }
`

const Price = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: ${({ theme }) => theme.layout.space.sm};

  strong {
    font-size: 1.75rem;
  }

  span {
    padding: 1px 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.25);
    font-size: 0.6875rem;
    font-weight: 700;
  }
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  caption {
    margin-bottom: ${({ theme }) => theme.layout.space.sm};
    text-align: left;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
    font-weight: 700;
  }

  th,
  td {
    padding: 12px 8px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.border};
    text-align: left;
    vertical-align: top;
  }

  thead th {
    color: ${({ theme }) => theme.colors.subText};
    font-weight: 700;
  }

  thead th:last-child,
  td:last-child {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }

  tbody th {
    width: 30%;
    font-weight: 700;
  }

  td {
    word-break: break-word;
  }
`

const Note = styled.p`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const Active = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  align-items: center;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  text-align: center;

  strong {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: ${({ theme }) => theme.colors.point};
  }

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const DemoReset = styled.button`
  align-self: center;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-decoration: underline;
`

const won = (n) => `${n.toLocaleString('ko-KR')}원`

function Premium() {
  const navigate = useNavigate()
  const plan = usePlanStore((s) => s.plan)
  const [data, setData] = useState(null)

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

  return (
    <>
      <BackBar title="프리미엄" fallback="/sites" />
      <Page>
        <Hero>
          <h1>프리미엄으로 더 크게 보여 주세요</h1>
          <p>사이트를 여러 개 만들고, 게임·포트폴리오 템플릿까지 전부 쓸 수 있어요.</p>
          {premium && (
            <Price>
              <strong>{won(premium.price)}</strong>/ {premium.period}
              {data.isExample && <span>예시</span>}
            </Price>
          )}
        </Hero>

        {data && (
          <Table>
            <caption>무료 / 프리미엄 비교</caption>
            <thead>
              <tr>
                <th scope="col">항목</th>
                <th scope="col">무료</th>
                <th scope="col">프리미엄</th>
              </tr>
            </thead>
            <tbody>
              {data.compare.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.free}</td>
                  <td>{row.premium}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {data?.isExample && (
          <Note>
            <ExampleTag /> 가격·용량은 발표용 예시값이에요.
          </Note>
        )}

        {plan === 'premium' ? (
          <>
            <Active>
              <strong>
                <Icon name="check" size={18} /> 프리미엄 사용 중이에요
              </strong>
              <Link to="/sites/new">템플릿 4종 보러 가기</Link>
            </Active>
            {/* 시연을 처음부터 다시 하기 위한 버튼 */}
            <DemoReset type="button" onClick={() => downgradePlan().catch(() => {})}>
              시연용: 무료로 되돌리기
            </DemoReset>
          </>
        ) : (
          <Button type="button" onClick={() => navigate('/premium/checkout')} disabled={!data}>
            프리미엄 시작
          </Button>
        )}
      </Page>
    </>
  )
}

export default Premium
