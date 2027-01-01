import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import styled from 'styled-components'
import {
  canOpenPage,
  deleteSite,
  editSite,
  isTitleMissing,
  pagePath,
  publishSite,
  setSiteTheme,
  syncSites,
  toSiteUrl,
  unpublishSite,
} from '../api/sites.js'
import { messageOf } from '../api/http.js'
import { getTemplate } from '../api/templates.js'
import BackBar from '../components/BackBar.jsx'
import BlockEditor from '../components/BlockEditor.jsx'
import BottomSheet from '../components/BottomSheet.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import PhotoPicker from '../components/PhotoPicker.jsx'
import SitePreview from '../components/SitePreview.jsx'
import { LoadFailed } from '../components/TimelineExtras.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { useSiteStore } from '../store/useSiteStore.js'
import { useThemeStore } from '../store/useThemeStore.js'

// S12 사이트 편집·미리보기: 제목 · 소개 · 대표 이미지 · 페이지 색 · 블록 → 미리보기에 바로 반영.
// 작성 중인 내용은 자동 저장되고, 방문자에게는 "공개하기 · 변경 내용 공개"를 눌러야 보인다.
const LIMITS = { title: 40, description: 100 }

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

  a {
    font-weight: 700;
    white-space: nowrap;
  }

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

const Cover = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};

  img {
    width: 96px;
    aspect-ratio: 16 / 9;
    border-radius: ${({ theme }) => theme.layout.radius.sm};
    object-fit: cover;
  }
`

const Management = styled.div`
  display: flex;
  justify-content: center;
  gap: ${({ theme }) => theme.layout.space.lg};

  button {
    min-height: 44px;
    border: 0;
    background: transparent;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    text-decoration: underline;
  }
`

const Hint = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-align: center;
`

const Looks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;

  button {
    min-height: 40px;
    padding: 0 14px;
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: transparent;
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  button[aria-checked='true'] {
    border-color: ${({ theme }) => theme.colors.point};
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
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
  const [pickingCover, setPickingCover] = useState(false)
  const [asking, setAsking] = useState(null) // null | 'unpublish' | 'delete'
  const [busy, setBusy] = useState(false)
  const appliedId = useThemeStore((s) => s.appliedId)
  const appliedName = useThemeStore((s) => s.appliedName)
  const appliedDesign = useThemeStore((s) => s.appliedDesign)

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

  const open = canOpenPage(site)

  // 공개 · 공개 취소 · 삭제: 하나씩, 실패하면 안내
  const run = async (task, done) => {
    setBusy(true)
    setPublishError('')
    try {
      await task(site.id)
      done()
    } catch (err) {
      setPublishError(messageOf(err))
    } finally {
      setBusy(false)
      setAsking(null)
    }
  }
  const publish = () => run(publishSite, () => setPublishedOpen(true))

  // 페이지 색: 템플릿 기본색 · 지금 앱에 적용한 테마 · (다른 테마를 입혀 뒀다면) 그 테마
  const looks = [
    { id: null, name: '템플릿 기본색', theme: null },
    ...(appliedDesign ? [{ id: appliedId, name: `내 테마 (${appliedName})`, theme: { id: appliedId, name: appliedName, design: appliedDesign } }] : []),
    ...(site.themeId && site.themeId !== appliedId
      ? [{ id: site.themeId, name: site.themeName, theme: { id: site.themeId, name: site.themeName, design: site.design } }]
      : []),
  ]

  return (
    <>
      <BackBar title="사이트 편집" fallback="/sites" />
      <Page>
        <HiddenTitle>사이트 편집·미리보기</HiddenTitle>

        <Address aria-label="사이트 주소">
          <Icon name="site" size={18} />
          <strong>{url}</strong>
          {open && (
            <a href={pagePath(site.subdomain)} target="_blank" rel="noreferrer">
              열기
            </a>
          )}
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
            <Cover>
              {site.coverImage && <img src={site.coverImage} alt="" />}
              <Button type="button" $variant="ghost" onClick={() => setPickingCover(true)}>
                대표 이미지 바꾸기
              </Button>
            </Cover>
          </div>
          <div>
            <CoverLabel>페이지 색</CoverLabel>
            <Looks role="radiogroup" aria-label="페이지 색">
              {looks.map((look) => (
                <button
                  key={look.id ?? 'default'}
                  type="button"
                  role="radio"
                  aria-checked={(site.themeId ?? null) === look.id}
                  onClick={() => setSiteTheme(site.id, look.theme)}
                >
                  {look.name}
                </button>
              ))}
            </Looks>
            {!appliedDesign && <Hint as="small">테마를 적용하면 그 테마의 색과 글꼴을 페이지에도 쓸 수 있어요.</Hint>}
          </div>
        </Section>

        <Section aria-label="페이지 내용">
          <SectionHead>
            <h2>페이지 내용</h2>
            <span>위에서부터 차례로 보여요</span>
          </SectionHead>
          <BlockEditor site={site} />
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
          <SitePreview site={site} mode={mode} editing />
        </Section>

        {(saveError || publishError) && <ErrorText role="alert">{saveError ? `저장하지 못했어요: ${saveError}` : publishError}</ErrorText>}
        {site.published && (
          <Hint role="status">
            {site.changed ? '고친 내용은 아직 방문자에게 보이지 않아요.' : '지금 내용이 모두 공개되어 있어요.'}
          </Hint>
        )}
        <Button type="button" onClick={publish} disabled={busy || !site.title.trim() || (site.published && !site.changed)}>
          {site.published ? '변경 내용 공개' : '공개하기'}
        </Button>
        <Management>
          {site.published && (
            <button type="button" onClick={() => setAsking('unpublish')}>
              공개 취소
            </button>
          )}
          <button type="button" onClick={() => setAsking('delete')}>
            사이트 삭제
          </button>
        </Management>
      </Page>

      {publishedOpen && (
        <BottomSheet label="공개 완료" onClose={() => setPublishedOpen(false)}>
          <h2>🎉 사이트를 공개했어요</h2>
          <p>
            {open
              ? '이제 아래 주소로 누구나 내 사이트를 볼 수 있어요.'
              : '데모에서는 이 브라우저에만 저장돼서 주소가 열리지 않아요. 로그인하면 실제로 열려요.'}
          </p>
          <PublishedUrl>
            <Icon name="site" size={20} />
            {url}
          </PublishedUrl>
          <SheetActions>
            {open && (
              <Button as="a" href={pagePath(site.subdomain)} target="_blank" rel="noreferrer">
                페이지 열기
              </Button>
            )}
            <Button type="button" $variant={open ? 'secondary' : 'primary'} onClick={() => navigate('/sites')}>
              내 웹으로
            </Button>
            <Button type="button" $variant="secondary" onClick={() => setPublishedOpen(false)}>
              계속 편집하기
            </Button>
          </SheetActions>
        </BottomSheet>
      )}

      {pickingCover && (
        <PhotoPicker
          siteId={site.id}
          extra={template ? [template.thumbnail] : []}
          onPick={(src) => editSite(site.id, { coverImage: src })}
          onClose={() => setPickingCover(false)}
        />
      )}

      {asking === 'unpublish' && (
        <BottomSheet label="공개 취소 확인" onClose={() => setAsking(null)}>
          <h2>공개를 취소할까요?</h2>
          <p>주소로 들어온 사람에게 페이지가 보이지 않아요. 만든 내용은 그대로 남아 있어서 다시 공개할 수 있어요.</p>
          <SheetActions>
            <Button type="button" disabled={busy} onClick={() => run(unpublishSite, () => {})}>
              공개 취소하기
            </Button>
            <Button type="button" $variant="secondary" disabled={busy} onClick={() => setAsking(null)}>
              닫기
            </Button>
          </SheetActions>
        </BottomSheet>
      )}

      {asking === 'delete' && (
        <BottomSheet label="사이트 삭제 확인" onClose={() => setAsking(null)}>
          <h2>이 사이트를 삭제할까요?</h2>
          <p>페이지 내용과 올린 사진이 모두 지워지고 되돌릴 수 없어요.</p>
          <SheetActions>
            <Button type="button" disabled={busy} onClick={() => run(deleteSite, () => navigate('/sites', { replace: true }))}>
              완전히 삭제
            </Button>
            <Button type="button" $variant="secondary" disabled={busy} onClick={() => setAsking(null)}>
              취소
            </Button>
          </SheetActions>
        </BottomSheet>
      )}
    </>
  )
}

export default SiteEdit
