import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getPlans } from '../api/plans.js'
import { canOpenPage, pagePath, pickMainSite, setMainSite, syncSites, toSiteUrl } from '../api/sites.js'
import { getTemplates } from '../api/templates.js'
import BottomSheet from '../components/BottomSheet.jsx'
import Button from '../components/Button.jsx'
import ExampleTag from '../components/ExampleTag.jsx'
import Icon from '../components/Icon.jsx'
import { LoadFailed } from '../components/TimelineExtras.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePlanStore } from '../store/usePlanStore.js'
import { useSiteStore } from '../store/useSiteStore.js'

// S10 내 웹(빌더 홈): 내 사이트 목록, 요금제별 사이트 한도, "새 사이트"
// 한도가 찼는데 "새 사이트"를 누르면 프리미엄 안내 시트를 띄운다.
const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.md};
  padding-bottom: ${({ theme }) => theme.layout.space.xl};
`

const Hero = styled.header`
  h1 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
  }

  p {
    margin: 4px 0 0;
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Quota = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`

const QuotaHead = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  strong {
    flex: 1;
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  b {
    color: ${({ theme }) => theme.colors.text};
  }
`

const Bar = styled.div`
  height: 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.border};
  overflow: hidden;

  div {
    height: 100%;
    width: ${({ $ratio }) => `${Math.min($ratio, 1) * 100}%`};
    border-radius: inherit;
    background: ${({ theme }) => theme.colors.point};
    transition: width 0.3s;
  }
`

const QuotaNote = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
    white-space: nowrap;
  }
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

const SiteCard = styled.li`
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: ${({ theme }) => theme.layout.space.md};
  align-items: center;
  padding: ${({ theme }) => theme.layout.space.sm};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
`

const Cover = styled.div`
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  overflow: hidden;
  background: ${({ theme }) => theme.colors.surface};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`

const SiteInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const Url = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: ${({ theme }) => theme.colors.point};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const SiteMeta = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  margin-top: 4px;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  flex-wrap: wrap;

  a {
    padding: 4px 12px;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.full};
    color: ${({ theme }) => theme.colors.text};
    font-weight: 700;
  }

  a:first-of-type {
    margin-left: auto;
  }
`

// 대표 사이트 표시 / "대표로 설정" 버튼 줄
const MainRow = styled.div`
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: 6px 4px 2px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  strong {
    color: ${({ theme }) => theme.colors.point};
  }

  button {
    min-height: 32px;
    padding: 0 12px;
    border: 1px solid ${({ theme }) => theme.colors.point};
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: transparent;
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
    white-space: nowrap;
  }
`

const Status = styled.span`
  padding: 0 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $on, theme }) => ($on ? theme.colors.point : theme.colors.surface)};
  color: ${({ $on, theme }) => ($on ? theme.colors.onPoint : theme.colors.subText)};
  font-size: 0.6875rem;
  font-weight: 700;
  white-space: nowrap;
`

const Empty = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.xl} ${({ theme }) => theme.layout.space.md};
  border: 1px dashed ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  color: ${({ theme }) => theme.colors.subText};
  text-align: center;

  strong {
    color: ${({ theme }) => theme.colors.text};
  }
`

const Compare = styled.ul`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  list-style: none;

  li {
    display: flex;
    justify-content: space-between;
    gap: ${({ theme }) => theme.layout.space.md};
    padding: 4px 0;
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  b {
    color: ${({ theme }) => theme.colors.point};
  }
`

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

function Sites() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const plan = usePlanStore((s) => s.plan)
  const allSites = useSiteStore((s) => s.mySites)
  const mainSiteId = useSiteStore((s) => s.mainSiteId)
  const loadFailed = useSiteStore((s) => s.loadFailed)
  const [data, setData] = useState(null)
  const [upsellOpen, setUpsellOpen] = useState(false)

  useEffect(() => {
    let ignore = false
    Promise.all([getPlans(), getTemplates()]).then(([plans, templates]) => {
      if (!ignore) setData({ plans, templateNames: Object.fromEntries(templates.map((t) => [t.id, t.name])) })
    })
    return () => {
      ignore = true
    }
  }, [])

  const sites = allSites.filter((s) => s.ownerId === me.id)
  const mainSite = pickMainSite(sites, mainSiteId)
  const currentPlan = data?.plans.plans.find((p) => p.id === plan)
  const premiumPlan = data?.plans.plans.find((p) => p.id === 'premium')
  const maxSites = currentPlan?.maxSites ?? 1
  const full = sites.length >= maxSites

  // 한도 안이면 템플릿 고르기로, 한도가 찼으면 프리미엄 안내
  const startNew = () => (full ? setUpsellOpen(true) : navigate('/sites/new'))

  return (
    <Page>
      <Hero>
        <h1>내 웹</h1>
        <p>템플릿을 고르고 몇 칸만 채우면 내 웹사이트가 생겨요.</p>
      </Hero>

      <Quota aria-label="사이트 한도">
        <QuotaHead>
          <strong>{currentPlan?.name ?? '무료'} 요금제</strong>
          <span>
            사이트 <b>{sites.length}</b>/{maxSites}개
          </span>
          {data?.plans.isExample && <ExampleTag />}
        </QuotaHead>
        <Bar $ratio={sites.length / maxSites} role="progressbar" aria-valuenow={sites.length} aria-valuemax={maxSites}>
          <div />
        </Bar>
        <QuotaNote>
          {plan === 'free' ? (
            <>
              무료는 사이트 {maxSites}개까지 만들 수 있어요. <Link to="/premium">프리미엄 보기</Link>
            </>
          ) : (
            '프리미엄으로 더 많은 사이트를 만들 수 있어요.'
          )}
        </QuotaNote>
      </Quota>

      <Button type="button" onClick={startNew}>
        <Icon name="create" size={20} /> 새 사이트
      </Button>

      <section>
        <SectionTitle>내 사이트</SectionTitle>
        {loadFailed ? (
          <LoadFailed onRetry={syncSites} />
        ) : sites.length === 0 ? (
          <Empty>
            <strong>아직 만든 사이트가 없어요.</strong>
            갤러리·블로그 템플릿은 무료예요. 첫 사이트를 만들어 보세요.
          </Empty>
        ) : (
          <List>
            {sites.map((site) => (
              <SiteCard key={site.id}>
                <Cover>{site.coverImage && <img src={site.coverImage} alt="" />}</Cover>
                <SiteInfo>
                  <strong>{site.title || '제목 없는 사이트'}</strong>
                  <Url>{toSiteUrl(site.subdomain)}</Url>
                  <SiteMeta>
                    <Status $on={site.published}>{site.published ? '공개됨' : '작성 중'}</Status>
                    {site.changed && <span>고친 내용 있음</span>}
                    <span>{data?.templateNames[site.templateId]}</span>
                    {canOpenPage(site) && (
                      <a href={pagePath(site.subdomain)} target="_blank" rel="noreferrer" aria-label={`${site.title} 열기`}>
                        열기
                      </a>
                    )}
                    <Link to={`/sites/${site.id}/edit`} aria-label={`${site.title || '사이트'} 편집`}>
                      편집
                    </Link>
                  </SiteMeta>
                </SiteInfo>
                <MainRow>
                  {site.id === mainSite?.id ? (
                    <>
                      <strong>★ 프로필 대표 사이트</strong>
                      <span>프로필 맨 위에 걸려요</span>
                    </>
                  ) : (
                    <>
                      <span>프로필 맨 위에 걸 사이트</span>
                      <button type="button" onClick={() => setMainSite(site.id).catch(() => {})}>
                        대표로 설정
                      </button>
                    </>
                  )}
                </MainRow>
              </SiteCard>
            ))}
          </List>
        )}
      </section>

      {upsellOpen && (
        <BottomSheet label="프리미엄 안내" onClose={() => setUpsellOpen(false)}>
          <h2>사이트를 더 만들려면 프리미엄이 필요해요</h2>
          <p>
            무료 요금제는 사이트 {maxSites}개까지예요. 프리미엄은 {premiumPlan?.maxSites}개까지 만들 수 있어요. <ExampleTag />
          </p>
          <Compare>
            {data?.plans.compare.slice(0, 3).map((row) => (
              <li key={row.label}>
                <span>{row.label}</span>
                <span>
                  {row.free} → <b>{row.premium}</b>
                </span>
              </li>
            ))}
          </Compare>
          <Actions>
            <Button type="button" onClick={() => navigate('/premium')}>
              프리미엄 알아보기
            </Button>
            <Button type="button" $variant="secondary" onClick={() => setUpsellOpen(false)}>
              다음에 할게요
            </Button>
          </Actions>
        </BottomSheet>
      )}
    </Page>
  )
}

export default Sites
