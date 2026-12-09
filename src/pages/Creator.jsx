import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { getThemesByCreator } from '../api/themes.js'
import BackBar from '../components/BackBar.jsx'
import ExampleTag from '../components/ExampleTag.jsx'
import ThemePreview from '../components/ThemePreview.jsx'
import { useAuthStore } from '../store/useAuthStore.js'

// S9 판매자 대시보드: 내가 올린 테마별 판매량·판매액(예시값)과 심사 상태(대기·통과·반려)
// 판매액 = 가격 × 판매량. 수수료·정산 비율은 정해지지 않아 계산하지 않는다.
const STATUS = {
  approved: { label: '통과', bg: '#DDF5E4', fg: '#1E7A3C' },
  pending: { label: '심사 대기', bg: '#FFF1CC', fg: '#8A5A00' },
  rejected: { label: '반려', bg: '#FDE1E1', fg: '#B42318' },
}

const won = (n) => `${n.toLocaleString('ko-KR')}원`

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
`

const Intro = styled.p`
  margin: 4px 0 0;
  color: ${({ theme }) => theme.colors.subText};
`

const Summary = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: ${({ theme }) => theme.layout.space.sm};
  margin: 0;
`

const Stat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.sm};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  text-align: center;

  dt {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  dd {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
    font-weight: 800;
    word-break: keep-all;
  }
`

const Note = styled.p`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -8px 0 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const SectionTitle = styled.h2`
  margin: 0 0 ${({ theme }) => theme.layout.space.sm};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
`

const List = styled.ul`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  margin: 0;
  padding: 0;
  list-style: none;
`

const Card = styled.li`
  display: grid;
  grid-template-columns: 72px 1fr;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
`

const Info = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};

  strong {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const Badge = styled.span`
  padding: 1px 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $status }) => STATUS[$status].bg};
  color: ${({ $status }) => STATUS[$status].fg};
  font-size: 0.6875rem;
  font-weight: 800;
  white-space: nowrap;
`

const Numbers = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  b {
    color: ${({ theme }) => theme.colors.text};
  }
`

const Reason = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.sm};
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  background: ${STATUS.rejected.bg};
  color: ${STATUS.rejected.fg};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const Hint = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const Upload = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: ${({ theme }) => theme.layout.space.md};
  border: 1px dashed ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-align: center;

  strong {
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }
`

const Skeleton = styled.div`
  height: 110px;
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`

function Creator() {
  const me = useAuthStore((s) => s.user)
  const [result, setResult] = useState({ key: null, themes: [] })

  useEffect(() => {
    let ignore = false
    getThemesByCreator(me.id).then((themes) => {
      if (!ignore) setResult({ key: me.id, themes })
    })
    return () => {
      ignore = true
    }
  }, [me.id])

  const loading = result.key !== me.id
  const { themes } = result
  const totalSales = themes.reduce((sum, t) => sum + t.sales, 0)
  const totalAmount = themes.reduce((sum, t) => sum + t.sales * t.price, 0)
  const count = (status) => themes.filter((t) => t.status === status).length

  return (
    <>
      <BackBar title="판매자 대시보드" fallback="/profile" />
      <Page>
        <header>
          <h1>내 테마 판매</h1>
          <Intro>내가 만든 테마를 마켓에 올리고 팔 수 있어요.</Intro>
        </header>

        <Summary aria-label="판매 요약">
          <Stat>
            <dt>총 판매</dt>
            <dd>{loading ? '…' : `${totalSales.toLocaleString('ko-KR')}건`}</dd>
          </Stat>
          <Stat>
            <dt>총 판매액</dt>
            <dd>{loading ? '…' : won(totalAmount)}</dd>
          </Stat>
          <Stat>
            <dt>올린 테마</dt>
            <dd>{loading ? '…' : `${themes.length}개`}</dd>
          </Stat>
        </Summary>
        <Note>
          <ExampleTag /> 판매량·판매액은 발표용 예시값이에요. (판매액 = 가격 × 판매량)
        </Note>

        <section aria-label="내 테마 목록">
          <SectionTitle>
            내 테마 {!loading && `· 통과 ${count('approved')} · 대기 ${count('pending')} · 반려 ${count('rejected')}`}
          </SectionTitle>
          <List>
            {loading && [0, 1, 2].map((i) => <Skeleton key={i} />)}
            {themes.map((t) => (
              <Card key={t.id} aria-label={`${t.name} ${STATUS[t.status].label}`}>
                <ThemePreview design={t.design} size="mini" />
                <Info>
                  <TitleRow>
                    <strong>{t.name}</strong>
                    <Badge $status={t.status}>{STATUS[t.status].label}</Badge>
                  </TitleRow>
                  <Numbers>
                    <span>
                      가격 <b>{t.price === 0 ? '무료' : won(t.price)}</b>
                    </span>
                    <span>
                      판매 <b>{t.sales.toLocaleString('ko-KR')}건</b>
                    </span>
                    <span>
                      판매액 <b>{won(t.sales * t.price)}</b>
                    </span>
                  </Numbers>
                  {t.status === 'approved' && (
                    <Hint>
                      마켓에서 판매 중 · <Link to={`/themes/${t.id}`}>마켓에서 보기</Link>
                    </Hint>
                  )}
                  {t.status === 'pending' && <Hint>심사가 끝나면 마켓에 올라가요.</Hint>}
                  {t.status === 'rejected' && <Reason>반려 사유: {t.rejectReason}</Reason>}
                </Info>
              </Card>
            ))}
          </List>
        </section>

        <Upload>
          <strong>새 테마 올리기</strong>
          테마 만들기 도구는 준비 중이에요.
        </Upload>
      </Page>
    </>
  )
}

export default Creator
