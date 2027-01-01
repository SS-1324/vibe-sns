import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import styled from 'styled-components'
import { editSite, isTitleMissing, publishSite, syncSites, toSiteUrl } from '../api/sites.js'
import { messageOf } from '../api/http.js'
import { getTemplate } from '../api/templates.js'
import BackBar from '../components/BackBar.jsx'
import BottomSheet from '../components/BottomSheet.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import SitePreview from '../components/SitePreview.jsx'
import { LoadFailed } from '../components/TimelineExtras.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { useSiteStore } from '../store/useSiteStore.js'

// S12 사이트 편집·미리보기: 제목·소개·대표 이미지 → 미리보기에 바로 반영, 모바일/웹 전환, "공개하기"(가짜)
// 입력할 때마다 store에 바로 저장한다(자동 저장).
const LIMITS = { title: 40, description: 100 }
const COVERS = ['p1', 'p3', 'p4', 'p7', 'p10', 'p12'].map((p) => `/mock/photos/${p}.svg`)

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.md};
  padding-bottom: ${({ theme }) => theme.layout.space.xl};
`

const HiddenTitle = styled.h1`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
`

const Address = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.surface};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  strong {
    flex: 1;
    overflow: hidden;
    color: ${({ theme }) => theme.colors.point};
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const Status = styled.span`
  padding: 0 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $on, theme }) => ($on ? theme.colors.point : theme.colors.border)};
  color: ${({ $on, theme }) => ($on ? theme.colors.onPoint : theme.colors.subText)};
  font-size: 0.6875rem;
  font-weight: 700;
  white-space: nowrap;
`

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
`

const SectionHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.sm};

  h2 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;

  input,
  textarea {
    width: 100%;
    padding: 12px ${({ theme }) => theme.layout.space.md};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.md};
    background: ${({ theme }) => theme.colors.background};
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
    font-weight: 400;
  }

  textarea {
    min-height: 80px;
    resize: vertical;
  }

  input:focus,
  textarea:focus {
    outline: 2px solid ${({ theme }) => theme.colors.point};
    outline-offset: -1px;
  }
`

const FieldHead = styled.span`
  display: flex;
  justify-content: space-between;

  small {
    color: ${({ theme }) => theme.colors.subText};
    font-weight: 400;
  }
`

const CoverLabel = styled.p`
  margin: 0 0 6px;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const Covers = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 6px;
`

const CoverOption = styled.button`
  position: relative;
  aspect-ratio: 1;
  padding: 0;
  border: 2px solid ${({ $selected, theme }) => ($selected ? theme.colors.point : 'transparent')};
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  overflow: hidden;
  background: ${({ theme }) => theme.colors.surface};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`

const ModeSwitch = styled.div`
  display: inline-flex;
  padding: 3px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.surface};
`

const ModeButton = styled.button`
  min-height: 32px;
  padding: 0 14px;
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $active, theme }) => ($active ? theme.colors.background : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.colors.text : theme.colors.subText)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
  box-shadow: ${({ $active }) => ($active ? '0 1px 4px rgba(0,0,0,0.12)' : 'none')};
`

const PublishedUrl = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.point};
  font-weight: 800;
  word-break: break-all;

  svg {
    flex-shrink: 0;
  }
`

const SheetActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const Notice = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const ErrorText = styled.p`
  margin: 0;
  color: #d64545;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

function SiteEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const site = useSiteStore((s) => s.mySites.find((x) => x.id === id && x.ownerId === me.id))
  const syncing = useSiteStore((s) => s.syncing)
  const saveError = useSiteStore((s) => s.saveError)
  const loadFailed = useSiteStore((s) => s.loadFailed)
  const [publishError, setPublishError] = useState('')
  const [template, setTemplate] = useState(null)
  const [mode, setMode] = useState('mobile')
  const [publishedOpen, setPublishedOpen] = useState(false)

  const templateId = site?.templateId
  useEffect(() => {
    if (!templateId) return
    let ignore = false
    getTemplate(templateId).then((t) => {
      if (!ignore) setTemplate(t)
    })
    return () => {
      ignore = true
    }
  }, [templateId])

  if (!site && syncing) return <BackBar title="사이트 편집" fallback="/sites" />
  if (!site && loadFailed) {
    return (
      <>
        <BackBar title="사이트 편집" fallback="/sites" />
        <LoadFailed onRetry={syncSites} />
      </>
    )
  }
  if (!site) {
    return (
      <>
        <BackBar title="사이트 편집" fallback="/sites" />
        <Notice>
          사이트를 찾을 수 없어요.
          <Link to="/sites">내 웹으로</Link>
        </Notice>
      </>
    )
  }

  const change = (key, limit) => (e) => editSite(site.id, { [key]: e.target.value.slice(0, limit) })
  const url = toSiteUrl(site.subdomain)

  const publish = async () => {
    setPublishError('')
    try {
      await publishSite(site.id)
      setPublishedOpen(true)
    } catch (err) {
      setPublishError(messageOf(err))
    }
  }

  return (
    <>
      <BackBar title="사이트 편집" fallback="/sites" />
      <Page>
        <HiddenTitle>사이트 편집·미리보기</HiddenTitle>

        <Address aria-label="사이트 주소">
          <Icon name="site" size={18} />
          <strong>{url}</strong>
          <Status $on={site.published}>{site.published ? '공개됨' : '작성 중'}</Status>
        </Address>

        <Section aria-label="기본 정보">
          <SectionHead>
            <h2>기본 정보</h2>
            <span>{template ? `${template.name} 템플릿 · 자동 저장` : '자동 저장'}</span>
          </SectionHead>
          <Field>
            <FieldHead>
              제목
              <small>
                {site.title.length}/{LIMITS.title}
              </small>
            </FieldHead>
            <input
              value={site.title}
              maxLength={LIMITS.title}
              placeholder="사이트 제목"
              onChange={change('title', LIMITS.title)}
            />
            {isTitleMissing(site) && (
              <ErrorText role="alert">공개한 사이트는 제목을 비울 수 없어요. 제목을 적으면 저장돼요.</ErrorText>
            )}
          </Field>
          <Field>
            <FieldHead>
              소개
              <small>
                {site.description.length}/{LIMITS.description}
              </small>
            </FieldHead>
            <textarea
              value={site.description}
              maxLength={LIMITS.description}
              placeholder="어떤 사이트인지 한두 줄로 소개해 주세요"
              onChange={change('description', LIMITS.description)}
            />
          </Field>
          <div>
            <CoverLabel>대표 이미지</CoverLabel>
            <Covers role="radiogroup" aria-label="대표 이미지">
              {[template?.thumbnail, ...COVERS].filter(Boolean).map((src, i) => (
                <CoverOption
                  key={src}
                  type="button"
                  role="radio"
                  aria-checked={site.coverImage === src}
                  aria-label={i === 0 && template ? '템플릿 기본 이미지' : `예시 이미지 ${i}`}
                  $selected={site.coverImage === src}
                  onClick={() => editSite(site.id, { coverImage: src })}
                >
                  <img src={src} alt="" />
                </CoverOption>
              ))}
            </Covers>
          </div>
        </Section>

        <Section aria-label="미리보기">
          <SectionHead>
            <h2>미리보기</h2>
            <ModeSwitch role="group" aria-label="미리보기 폭">
              <ModeButton type="button" $active={mode === 'mobile'} aria-pressed={mode === 'mobile'} onClick={() => setMode('mobile')}>
                모바일
              </ModeButton>
              <ModeButton type="button" $active={mode === 'web'} aria-pressed={mode === 'web'} onClick={() => setMode('web')}>
                웹
              </ModeButton>
            </ModeSwitch>
          </SectionHead>
          <SitePreview site={site} kind={template?.kind ?? site.templateId} mode={mode} />
        </Section>

        {(saveError || publishError) && <ErrorText role="alert">{saveError ? `저장하지 못했어요: ${saveError}` : publishError}</ErrorText>}
        <Button type="button" onClick={publish} disabled={!site.title.trim()}>
          {site.published ? '변경 내용 공개하기' : '공개하기'}
        </Button>
      </Page>

      {publishedOpen && (
        <BottomSheet label="공개 완료" onClose={() => setPublishedOpen(false)}>
          <h2>🎉 사이트를 공개했어요</h2>
          <p>이제 아래 주소로 누구나 내 사이트를 볼 수 있어요. (발표용 프로토타입이라 실제로 열리지는 않아요)</p>
          <PublishedUrl>
            <Icon name="site" size={20} />
            {url}
          </PublishedUrl>
          <SheetActions>
            <Button type="button" onClick={() => navigate('/sites')}>
              내 웹으로
            </Button>
            <Button type="button" $variant="secondary" onClick={() => setPublishedOpen(false)}>
              계속 편집하기
            </Button>
          </SheetActions>
        </BottomSheet>
      )}
    </>
  )
}

export default SiteEdit
