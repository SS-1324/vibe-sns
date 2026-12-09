import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { buildFeed } from '../api/feed.js'
import { getPosts } from '../api/posts.js'
import { toSiteUrl } from '../api/sites.js'
import { getUser, getUsers } from '../api/users.js'
import Icon from '../components/Icon.jsx'
import PlanBadge from '../components/PlanBadge.jsx'
import PostCard from '../components/PostCard.jsx'
import ThemePreview from '../components/ThemePreview.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePostStore } from '../store/usePostStore.js'
import { useSiteStore } from '../store/useSiteStore.js'
import { useThemeStore } from '../store/useThemeStore.js'
import { defaultTheme } from '../themes/defaultTheme.js'

// S13 프로필: 내 정보 + 적용 중인 테마 + 내 웹사이트 + 판매자 대시보드 입구 + 내 글
// 시연 6단계 "바뀐 테마, 내 글, 내 웹사이트가 한곳에 모인 모습"을 보여 주는 화면.
const Head = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md}
    ${({ theme }) => theme.layout.space.md};
`

const Who = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};

  img {
    width: 72px;
    height: 72px;
    border-radius: 50%;
  }

  h1 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
  }

  p {
    margin: 2px 0 0;
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Bio = styled.p`
  margin: 0;
`

const Stats = styled.ul`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.lg};
  margin: 0;
  padding: 0;
  list-style: none;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  b {
    margin-right: 4px;
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }
`

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`

const SectionHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  h2 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }

  a {
    color: ${({ theme }) => theme.colors.point};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 700;
  }
`

const ThemeCard = styled(Link)`
  display: grid;
  grid-template-columns: 96px 1fr auto;
  gap: ${({ theme }) => theme.layout.space.md};
  align-items: center;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};

  span {
    display: block;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  strong {
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  svg {
    color: ${({ theme }) => theme.colors.subText};
    transform: rotate(180deg);
  }
`

const SiteRow = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.sm};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};

  img {
    width: 56px;
    height: 42px;
    border-radius: ${({ theme }) => theme.layout.radius.sm};
    object-fit: cover;
  }

  div {
    flex: 1;
    min-width: 0;
  }

  strong,
  span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    color: ${({ theme }) => theme.colors.point};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 700;
  }
`

const Status = styled.em`
  padding: 0 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $on, theme }) => ($on ? theme.colors.point : theme.colors.surface)};
  color: ${({ $on, theme }) => ($on ? theme.colors.onPoint : theme.colors.subText)};
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
  white-space: nowrap;
`

const Empty = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const CreatorLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border: 1px dashed ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};

  div {
    flex: 1;
  }

  span {
    display: block;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  > svg:last-child {
    color: ${({ theme }) => theme.colors.subText};
    transform: rotate(180deg);
  }
`

const PostsTitle = styled.h2`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md} 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
`

const Logout = styled.button`
  display: block;
  margin: ${({ theme }) => theme.layout.space.lg} auto;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-decoration: underline;
`

function Profile() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const myNewPosts = usePostStore((s) => s.myPosts)
  const myReposts = usePostStore((s) => s.myReposts)
  const allSites = useSiteStore((s) => s.mySites)
  const appliedName = useThemeStore((s) => s.appliedName)
  const appliedId = useThemeStore((s) => s.appliedId)
  const appliedDesign = useThemeStore((s) => s.appliedDesign)
  const ownedCount = useThemeStore((s) => s.ownedIds.length)
  const [result, setResult] = useState({ key: null, profile: null, posts: [], users: {} })

  useEffect(() => {
    let ignore = false
    Promise.all([getUser(me.id), getPosts(), getUsers()]).then(([profile, posts, list]) => {
      const users = Object.fromEntries(list.map((u) => [u.id, u]))
      if (!ignore) setResult({ key: me.id, profile, posts, users })
    })
    return () => {
      ignore = true
    }
  }, [me.id])

  const sites = allSites.filter((s) => s.ownerId === me.id)
  // 내 글 + 내가 리포스트한 글 (리포스트 대상은 전체 글에서 찾는다)
  const allPosts = [...myNewPosts, ...result.posts]
  const posts = allPosts.filter((p) => p.authorId === me.id)
  const items = buildFeed(
    posts,
    myReposts.map((r) => ({ ...r, userId: me.id })),
    allPosts,
  )
  const myIds = new Set(myNewPosts.map((p) => p.id))
  const authorOf = (id) => (id === me.id ? { id: me.id, name: me.name, avatar: me.avatar } : result.users[id])

  return (
    <>
      <Head>
        <Who>
          <UserAvatar src={me.avatar} size={72} />
          <div>
            <h1>
              {me.name} <PlanBadge />
            </h1>
            <p>@{me.id}</p>
          </div>
        </Who>
        {result.profile?.bio && <Bio>{result.profile.bio}</Bio>}
        <Stats aria-label="내 활동">
          <li>
            <b>{posts.length}</b>글
          </li>
          <li>
            <b>{sites.length}</b>웹사이트
          </li>
          <li>
            <b>{ownedCount}</b>받은 테마
          </li>
        </Stats>
      </Head>

      <Section aria-label="적용 중인 테마">
        <SectionHead>
          <h2>적용 중인 테마</h2>
          <Link to="/themes">마켓 가기</Link>
        </SectionHead>
        <ThemeCard to="/themes/mine" aria-label={`적용 중인 테마 ${appliedName}, 보관함 열기`}>
          <ThemePreview design={appliedDesign ?? defaultTheme} size="small" />
          <div>
            <span>{appliedId === defaultTheme.id ? '아직 기본 테마예요' : '지금 내 SNS 테마'}</span>
            <strong>{appliedName}</strong>
          </div>
          <Icon name="back" size={18} />
        </ThemeCard>
      </Section>

      <Section aria-label="내 웹사이트">
        <SectionHead>
          <h2>내 웹사이트</h2>
          <Link to="/sites">내 웹 가기</Link>
        </SectionHead>
        {sites.length === 0 ? (
          <Empty>
            아직 만든 웹사이트가 없어요. <Link to="/sites/new">첫 사이트 만들기</Link>
          </Empty>
        ) : (
          sites.map((site) => (
            <SiteRow key={site.id} to={`/sites/${site.id}/edit`}>
              {site.coverImage && <img src={site.coverImage} alt="" />}
              <div>
                <strong>{site.title || '제목 없는 사이트'}</strong>
                <span>{toSiteUrl(site.subdomain)}</span>
              </div>
              <Status $on={site.published}>{site.published ? '공개됨' : '작성 중'}</Status>
            </SiteRow>
          ))
        )}
      </Section>

      <Section aria-label="테마 판매">
        <CreatorLink to="/creator">
          <Icon name="theme" size={24} />
          <div>
            <strong>판매자 대시보드</strong>
            <span>내가 만든 테마의 판매량과 심사 상태</span>
          </div>
          <Icon name="back" size={18} />
        </CreatorLink>
      </Section>

      <PostsTitle>내 글 · 리포스트</PostsTitle>
      {result.key === me.id && items.length === 0 && (
        <Empty style={{ padding: 16 }}>
          아직 쓴 글이 없어요. <Link to="/compose">첫 글 쓰기</Link>
        </Empty>
      )}
      {items.map(({ key, post, repostedBy }) => (
        <PostCard
          key={key}
          post={post}
          author={authorOf(post.authorId)}
          isMine={myIds.has(post.id)}
          repostedBy={repostedBy ? authorOf(repostedBy) : null}
        />
      ))}

      <Logout
        type="button"
        onClick={() => {
          logout()
          navigate('/login', { replace: true })
        }}
      >
        로그아웃
      </Logout>
    </>
  )
}

export default Profile
