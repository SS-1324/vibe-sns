import styled from 'styled-components'
import { isFilled, isPageImage, isSafeLink } from '../api/siteBlocks.js'
import { sanitizeDesign } from '../themes/sanitizeDesign.js'

// 개인 웹페이지 한 장. 편집 화면의 미리보기와 공개 페이지(/w/아이디)가 똑같이 이 부품으로 그린다.
// SNS 테마와 섞이지 않게, 색 · 글꼴은 아래 page 값(CSS 변수)만 쓴다. 크기는 em이라 바깥 글자 크기를 따라간다.
// wide: 넓은 화면 배치, editing: 비어 있는 블록의 자리를 보여 줄지
const ACCENTS = { gallery: '#C2447B', blog: '#4A6B2E', portfolio: '#4B5BB5', game: '#7A2E8E' }
const BASE = { background: '#FFFFFF', surface: '#F4F3F8', text: '#1D1B24', subText: '#6B6880', border: '#E4E2EC', onPoint: '#FFFFFF' }

// 테마를 입혔으면 테마 값(안전 검사를 거쳐서), 아니면 템플릿 기본색
function pageStyle(design, templateId) {
  const safe = design ? sanitizeDesign(design) : null
  const colors = safe?.colors ?? { ...BASE, point: ACCENTS[templateId] ?? ACCENTS.gallery }
  return {
    '--page-bg': colors.background,
    '--page-surface': colors.surface,
    '--page-text': colors.text,
    '--page-sub': colors.subText,
    '--page-border': colors.border,
    '--page-point': colors.point,
    '--page-on-point': colors.onPoint,
    ...(safe ? { fontFamily: safe.font.family } : {}),
  }
}

const Page = styled.div`
  min-height: 100%;
  background: var(--page-bg);
  color: var(--page-text);
  line-height: 1.6;
  overflow-wrap: anywhere;

  /* 안내 창 안에서 미리보기로 그릴 때, 창의 글자색을 물려받지 않게 한다 */
  && p {
    color: inherit;
  }
`

const Hero = styled.header`
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: ${({ $wide }) => ($wide ? '22em' : '14em')};
  padding: ${({ $wide }) => ($wide ? '3em 2em' : '1.5em 1.25em')};
  background: var(--page-point) center / cover;
  color: #ffffff;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.65), rgba(0, 0, 0, 0.1));
  }

  div {
    position: relative;
    width: 100%;
    max-width: 48em;
    margin: 0 auto;
  }

  h1 {
    margin: 0;
    font-size: ${({ $wide }) => ($wide ? '2.5em' : '1.75em')};
    line-height: 1.2;
  }

  p {
    margin: 0.5em 0 0;
    white-space: pre-line;
  }
`

const Body = styled.main`
  display: flex;
  flex-direction: column;
  gap: 1.25em;
  max-width: 52em;
  margin: 0 auto;
  padding: ${({ $wide }) => ($wide ? '3em 2em' : '1.5em 1.25em')};
`

const Heading = styled.h2`
  margin: 0.5em 0 0;
  color: var(--page-point);
  font-size: 1.375em;
  line-height: 1.3;
`

const Text = styled.p`
  margin: 0;
  white-space: pre-wrap; /* 적은 줄바꿈 그대로 */
`

const Figure = styled.figure`
  margin: 0;

  img {
    width: 100%;
    max-height: 40em;
    border-radius: 0.75em;
    object-fit: contain;
    background: var(--page-surface);
  }

  figcaption {
    margin-top: 0.5em;
    color: var(--page-sub);
    font-size: 0.875em;
    text-align: center;
  }
`

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(${({ $wide }) => ($wide ? 3 : 2)}, minmax(0, 1fr));
  gap: 0.5em;

  img {
    width: 100%;
    aspect-ratio: 1;
    border-radius: 0.5em;
    object-fit: cover;
    background: var(--page-surface);
  }
`

const LinkButton = styled.a`
  display: inline-flex;
  align-items: center;
  align-self: center;
  justify-content: center;
  min-width: 12em;
  max-width: 100%;
  min-height: 3em;
  padding: 0.5em 1.5em;
  border-radius: 999px;
  background: var(--page-point);
  color: var(--page-on-point);
  font-weight: 700;
  text-align: center;
  text-decoration: none;
`

const Divider = styled.hr`
  width: 100%;
  margin: 0.5em 0;
  border: 0;
  border-top: 1px solid var(--page-border);
`

const Posts = styled.ul`
  display: grid;
  grid-template-columns: ${({ $wide }) => ($wide ? 'repeat(3, minmax(0, 1fr))' : 'minmax(0, 1fr)')};
  gap: 0.75em;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
    padding: 1em;
    border-radius: 0.75em;
    background: var(--page-surface);
  }

  img {
    width: 100%;
    aspect-ratio: 16 / 9;
    border-radius: 0.5em;
    object-fit: cover;
  }

  p {
    margin: 0;
    white-space: pre-line;
  }

  time {
    margin-top: auto;
    color: var(--page-sub);
    font-size: 0.8125em;
  }
`

const Empty = styled.div`
  margin: 0;
  padding: 1em;
  border: 1px dashed var(--page-border);
  border-radius: 0.75em;
  color: var(--page-sub);
  text-align: center;
`

const Footer = styled.footer`
  padding: 1.5em;
  border-top: 1px solid var(--page-border);
  color: var(--page-sub);
  font-size: 0.8125em;
  text-align: center;
`

const EMPTY_TEXT = {
  heading: '제목을 적어 주세요',
  text: '글을 적어 주세요',
  image: '사진을 골라 주세요',
  gallery: '갤러리에 사진을 넣어 주세요',
  link: '버튼 이름과 https 주소를 적어 주세요',
  posts: '글을 쓰면 최근 글 3개가 여기에 보여요',
}

const dateOf = (iso) => new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })

function Block({ block, posts, wide }) {
  switch (block.type) {
    case 'heading':
      return <Heading>{block.text}</Heading>
    case 'text':
      return <Text>{block.text}</Text>
    case 'image':
      return (
        <Figure>
          <img src={block.src} alt={block.caption || ''} loading="lazy" />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </Figure>
      )
    case 'gallery':
      return (
        <Gallery $wide={wide}>
          {block.images.filter(isPageImage).map((src, i) => (
            <img key={`${i}-${src}`} src={src} alt="" loading="lazy" />
          ))}
        </Gallery>
      )
    case 'link':
      // 새 창으로 열고, 어디서 왔는지 · 우리 창을 다룰 권한을 넘기지 않는다
      return (
        <LinkButton href={isSafeLink(block.url) ? block.url : undefined} target="_blank" rel="noopener noreferrer nofollow ugc">
          {block.label}
        </LinkButton>
      )
    case 'posts':
      return (
        <Posts $wide={wide}>
          {posts.map((post) => (
            <li key={post.id}>
              {isPageImage(post.photos?.[0]) && <img src={post.photos[0]} alt="" loading="lazy" />}
              {post.text && <p>{post.text}</p>}
              <time dateTime={post.createdAt}>{dateOf(post.createdAt)}</time>
            </li>
          ))}
        </Posts>
      )
    default:
      return <Divider />
  }
}

function SitePage({ site, posts = [], wide = false, editing = false, footer = 'made with vibe-sns' }) {
  const blocks = (site.blocks ?? []).filter((b) => editing || isFilled(b, posts))
  return (
    <Page style={pageStyle(site.design, site.templateId)}>
      <Hero $wide={wide} style={isPageImage(site.coverImage) ? { backgroundImage: `url("${site.coverImage}")` } : undefined}>
        <div>
          <h1>{site.title.trim() || '제목을 입력해 주세요'}</h1>
          {site.description && <p>{site.description}</p>}
        </div>
      </Hero>
      {blocks.length > 0 && (
        <Body as={editing ? 'div' : 'main'} $wide={wide}>
          {blocks.map((block) =>
            isFilled(block, posts) ? (
              <Block key={block.id} block={block} posts={posts} wide={wide} />
            ) : (
              <Empty key={block.id}>{EMPTY_TEXT[block.type]}</Empty>
            ),
          )}
        </Body>
      )}
      <Footer>{footer}</Footer>
    </Page>
  )
}

export default SitePage
