import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getPlans } from '../api/plans.js'
import { createSite } from '../api/sites.js'
import { getTemplates } from '../api/templates.js'
import BackBar from '../components/BackBar.jsx'
import BottomSheet from '../components/BottomSheet.jsx'
import Button from '../components/Button.jsx'
import ExampleTag from '../components/ExampleTag.jsx'
import Icon from '../components/Icon.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePlanStore } from '../store/usePlanStore.js'
import { useSiteStore } from '../store/useSiteStore.js'

// S11 템플릿 고르기: 4종 카드(무료/프리미엄). 프리미엄 템플릿은 무료 사용자에게 잠금.
// 고른 템플릿으로 사이트를 만들고 편집 화면(/sites/:id/edit)으로 간다.
const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  padding-bottom: calc(120px + env(safe-area-inset-bottom));

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    padding-bottom: 120px;
  }
`

const Intro = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
`

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.layout.space.md};
`

const Card = styled.button`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: ${({ theme }) => theme.layout.space.sm};
  border: 2px solid ${({ $selected, theme }) => ($selected ? theme.colors.point : theme.colors.border)};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  text-align: left;
  transition: border-color 0.15s, transform 0.1s;

  &:active {
    transform: scale(0.98);
  }

  strong {
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    line-height: 1.4;
  }
`

const Thumb = styled.div`
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: ${({ $locked }) => ($locked ? 'grayscale(0.5) brightness(0.85)' : 'none')};
  }
`

const LockBadge = styled.span`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;

  span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.55);
  }
`

const Picked = styled.span`
  position: absolute;
  top: 6px;
  right: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
`

const Tier = styled.span`
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $premium, theme }) => ($premium ? theme.colors.text : theme.colors.surface)};
  color: ${({ $premium, theme }) => ($premium ? theme.colors.background : theme.colors.subText)};
  font-size: 0.6875rem;
  font-weight: 700;
`

const Skeleton = styled.div`
  aspect-ratio: 3 / 4;
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`

const Footer = styled.div`
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(64px + env(safe-area-inset-bottom));
  z-index: 15;
  padding: ${({ theme }) => theme.layout.space.md};
  background: ${({ theme }) => theme.colors.background};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  button {
    width: 100%;
  }

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    /* 가운데 본문 열(600px) 폭에 맞춘다 */
    left: calc(50% - 426px + 252px);
    right: auto;
    bottom: 0;
    width: 600px;
  }
`

const Blocked = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.lg};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};

  strong {
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
  }

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const SheetActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const ErrorText = styled.p`
  margin: 0 0 ${({ theme }) => theme.layout.space.sm};
  color: #d64545;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

function SiteNew() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const plan = usePlanStore((s) => s.plan)
  const allSites = useSiteStore((s) => s.mySites)
  const [data, setData] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [lockedTemplate, setLockedTemplate] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let ignore = false
    Promise.all([getTemplates(), getPlans()]).then(([templates, plans]) => {
      if (!ignore) setData({ templates, plans })
    })
    return () => {
      ignore = true
    }
  }, [])

  const isPremium = plan === 'premium'
  const mySites = allSites.filter((s) => s.ownerId === me.id)
  const maxSites = data?.plans.plans.find((p) => p.id === plan)?.maxSites ?? 1
  const full = data && mySites.length >= maxSites
  const selected = data?.templates.find((t) => t.id === selectedId)

  // 잠긴(프리미엄) 템플릿은 고르지 않고 안내를 띄운다
  const pick = (template) => {
    if (template.tier === 'premium' && !isPremium) return setLockedTemplate(template)
    setSelectedId(template.id)
  }

  // 주소(첫 사이트는 아이디, 두 번째부터 아이디-번호)와 한도 검사는 api · 서버가 맡는다
  const create = async () => {
    if (!selected || full || busy) return
    setBusy(true)
    setError('')
    try {
      const site = await createSite(selected)
      navigate(`/sites/${site.id}/edit`, { replace: true })
    } catch (err) {
      setError(err.fieldErrors?.templateId ?? err.message)
      setBusy(false)
    }
  }

  return (
    <>
      <BackBar title="템플릿 고르기" fallback="/sites" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>템플릿 고르기</h1>
      <Page>
        {full ? (
          // 주소로 바로 들어와도 한도를 넘지 않게 막는다
          <Blocked role="alert">
            <strong>사이트를 더 만들 수 없어요</strong>
            <p>
              {isPremium ? '프리미엄' : '무료'} 요금제는 사이트 {maxSites}개까지예요. <ExampleTag />
            </p>
            {!isPremium && <Link to="/premium">프리미엄 알아보기</Link>}
            <Link to="/sites">내 웹으로 돌아가기</Link>
          </Blocked>
        ) : (
          <>
            <Intro>어떤 웹사이트를 만들까요? 템플릿을 하나 골라 주세요.</Intro>
            <Grid>
              {!data && [0, 1, 2, 3].map((i) => <Skeleton key={i} />)}
              {data?.templates.map((t) => {
                const premium = t.tier === 'premium'
                const locked = premium && !isPremium
                return (
                  <Card
                    key={t.id}
                    type="button"
                    $selected={selectedId === t.id}
                    aria-pressed={selectedId === t.id}
                    aria-label={`${t.name} 템플릿${locked ? ' (프리미엄 잠금)' : ''}`}
                    onClick={() => pick(t)}
                  >
                    <Thumb $locked={locked}>
                      <img src={t.thumbnail} alt="" />
                      {locked && (
                        <LockBadge>
                          <span>
                            <Icon name="lock" size={22} />
                          </span>
                        </LockBadge>
                      )}
                      {selectedId === t.id && (
                        <Picked>
                          <Icon name="check" size={16} />
                        </Picked>
                      )}
                    </Thumb>
                    <Tier $premium={premium}>
                      {locked && <Icon name="lock" size={11} />}
                      {premium ? '프리미엄' : '무료'}
                    </Tier>
                    <strong>{t.name}</strong>
                    <p>{t.description}</p>
                  </Card>
                )
              })}
            </Grid>
          </>
        )}
      </Page>

      {!full && (
        <Footer>
          {error && <ErrorText role="alert">{error}</ErrorText>}
          <Button type="button" disabled={!selected || busy} onClick={create}>
            {busy ? '만드는 중…' : selected ? '이 템플릿으로 만들기' : '템플릿을 골라 주세요'}
          </Button>
        </Footer>
      )}

      {lockedTemplate && (
        <BottomSheet label="프리미엄 템플릿 안내" onClose={() => setLockedTemplate(null)}>
          <h2>{lockedTemplate.name}은 프리미엄 템플릿이에요</h2>
          <p>프리미엄으로 바꾸면 게임·포트폴리오를 포함한 템플릿 4종을 모두 쓸 수 있어요.</p>
          <SheetActions>
            <Button type="button" onClick={() => navigate('/premium')}>
              프리미엄 알아보기
            </Button>
            <Button type="button" $variant="secondary" onClick={() => setLockedTemplate(null)}>
              무료 템플릿 고르기
            </Button>
          </SheetActions>
        </BottomSheet>
      )}
    </>
  )
}

export default SiteNew
