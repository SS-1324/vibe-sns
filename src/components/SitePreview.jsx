import styled, { css } from 'styled-components'
import { toSiteUrl } from '../api/sites.js'

// 웹페이지 빌더 미리보기. 사이트는 SNS 테마와 별개라 템플릿마다 고정 색을 쓴다.
// mode: 'mobile'(좁은 폭, 1~2열) | 'web'(넓은 폭, 3~4열)
const ACCENTS = {
  gallery: '#E2669B',
  blog: '#5A7D3A',
  portfolio: '#4B5BB5',
  game: '#7A2E8E',
}

const SAMPLE = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p9'].map((p) => `/mock/photos/${p}.svg`)
const BLOG_POSTS = ['오늘 그린 그림 이야기', '테마 만들기 기록 #3', '좋아하는 색 조합 모음']

const Frame = styled.div`
  width: ${({ $mode }) => ($mode === 'mobile' ? '280px' : '100%')};
  max-width: 100%;
  margin: 0 auto;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ $mode }) => ($mode === 'mobile' ? '28px' : '12px')};
  overflow: hidden;
  background: #ffffff;
  color: #1d1b24;
  font-size: 13px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
  transition: width 0.25s ease;
`

const Chrome = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #f1f0f5;
  border-bottom: 1px solid #e4e2ec;

  i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #d4d1de;
  }

  span {
    flex: 1;
    overflow: hidden;
    padding: 3px 10px;
    border-radius: 999px;
    background: #ffffff;
    color: #6b6880;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const Hero = styled.header`
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: ${({ $mode }) => ($mode === 'mobile' ? '150px' : '200px')};
  padding: 16px;
  background: ${({ $cover, $accent }) => ($cover ? `center / cover url(${$cover})` : $accent)};
  color: #ffffff;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0));
  }

  h2,
  p {
    position: relative;
    margin: 0;
    word-break: break-word;
  }

  h2 {
    font-size: ${({ $mode }) => ($mode === 'mobile' ? '20px' : '26px')};
    line-height: 1.25;
  }

  p {
    margin-top: 4px;
    opacity: 0.9;
  }
`

const Body = styled.div`
  padding: 14px;
`

const Label = styled.h3`
  margin: 0 0 8px;
  color: ${({ $accent }) => $accent};
  font-size: 12px;
  letter-spacing: 0.04em;
`

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $mode }) => ($mode === 'mobile' ? 2 : 4)}, 1fr);
  gap: 6px;

  img {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 6px;
    object-fit: cover;
  }
`

const Posts = styled.ul`
  display: grid;
  grid-template-columns: ${({ $mode }) => ($mode === 'mobile' ? '1fr' : 'repeat(3, 1fr)')};
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    padding: 10px;
    border: 1px solid #ece9f2;
    border-radius: 8px;
  }

  strong {
    display: block;
    margin-bottom: 4px;
  }

  span {
    color: #8a8799;
    font-size: 11px;
  }
`

const Works = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $mode }) => ($mode === 'mobile' ? 1 : 3)}, 1fr);
  gap: 8px;

  div {
    overflow: hidden;
    border-radius: 8px;
    background: #f4f3f8;
  }

  img {
    width: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
  }

  span {
    display: block;
    padding: 6px 8px;
    font-weight: 700;
  }
`

const Game = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 20px;
  border-radius: 10px;
  background: #1a1426;
  color: #ffffff;

  b {
    font-size: 28px;
  }

  span {
    padding: 6px 18px;
    border-radius: 999px;
    background: ${({ $accent }) => $accent};
    font-weight: 700;
  }
`

const Footer = styled.footer`
  padding: 10px 14px;
  border-top: 1px solid #ece9f2;
  color: #8a8799;
  font-size: 11px;
  text-align: center;

  ${({ $mode }) =>
    $mode === 'mobile' &&
    css`
      padding-bottom: 16px;
    `}
`

function Content({ kind, mode, accent }) {
  if (kind === 'blog') {
    return (
      <>
        <Label $accent={accent}>최근 글</Label>
        <Posts $mode={mode}>
          {BLOG_POSTS.map((title, i) => (
            <li key={title}>
              <strong>{title}</strong>
              <span>12월 {3 - i}일</span>
            </li>
          ))}
        </Posts>
      </>
    )
  }
  if (kind === 'portfolio') {
    return (
      <>
        <Label $accent={accent}>작업물</Label>
        <Works $mode={mode}>
          {SAMPLE.slice(0, 3).map((src, i) => (
            <div key={src}>
              <img src={src} alt="" />
              <span>프로젝트 {i + 1}</span>
            </div>
          ))}
        </Works>
      </>
    )
  }
  if (kind === 'game') {
    return (
      <Game $accent={accent}>
        <b>🐱 점프!</b>
        <span>게임 시작</span>
      </Game>
    )
  }
  return (
    <>
      <Label $accent={accent}>갤러리</Label>
      <Gallery $mode={mode}>
        {SAMPLE.slice(0, mode === 'mobile' ? 4 : 8).map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </Gallery>
    </>
  )
}

function SitePreview({ site, kind, mode = 'mobile' }) {
  const accent = ACCENTS[kind] ?? ACCENTS.gallery
  return (
    <Frame $mode={mode} data-mode={mode} aria-label={`${mode === 'mobile' ? '모바일' : '웹'} 미리보기`}>
      <Chrome>
        <i />
        <i />
        <i />
        <span>{toSiteUrl(site.subdomain)}</span>
      </Chrome>
      <Hero $mode={mode} $cover={site.coverImage} $accent={accent}>
        <h2>{site.title.trim() || '제목을 입력해 주세요'}</h2>
        {site.description && <p>{site.description}</p>}
      </Hero>
      <Body>
        <Content kind={kind} mode={mode} accent={accent} />
      </Body>
      <Footer $mode={mode}>made with vibe-sns</Footer>
    </Frame>
  )
}

export default SitePreview
