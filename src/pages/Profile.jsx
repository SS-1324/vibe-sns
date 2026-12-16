import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { buildFeed } from '../api/feed.js'
import { isServerPost, loadTimeline } from '../api/posts.js'
import { pickMainSite } from '../api/sites.js'
import { signOut } from '../api/auth.js'
import { getUser, getUsers } from '../api/users.js'
import BottomSheet from '../components/BottomSheet.jsx'
import Icon from '../components/Icon.jsx'
import PlanBadge from '../components/PlanBadge.jsx'
import PostCard from '../components/PostCard.jsx'
import ProfileHeader from '../components/ProfileHeader.jsx'
import { useFollows } from '../hooks/useFollows.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePostStore } from '../store/usePostStore.js'
import { useSiteStore } from '../store/useSiteStore.js'
import { useThemeStore } from '../store/useThemeStore.js'
import { defaultTheme } from '../themes/defaultTheme.js'

// S13 프로필 (PRD v1.1):
// 맨 위 = 메인 웹(트위터 헤더 자리) → 프로필 정보 → 적용 중인 테마 한 줄 → 글·리포스트 목록.
// 판매자 대시보드 · 테마 보관함 · 로그아웃은 ⋯ 메뉴 안으로 옮겨 정보가 줄줄이 이어지지 않게 했다.
const MenuButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1;
`

const ThemeLine = styled(Link)`
  display: inline-flex;
  align-self: flex-start;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  b {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: ${({ theme }) => theme.colors.point};
  }

  svg {
    flex-shrink: 0;
    transform: rotate(180deg);
  }
`

const PostsTitle = styled.h2`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md} 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
`

const Empty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const MenuItem = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  min-height: 52px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};

  div {
    display: flex;
    flex-direction: column;
  }

  strong {
    font-weight: 700;
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const EditLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const LogoutButton = styled.button`
  min-height: 44px;
  border: 0;
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
  font-weight: 700;
  text-decoration: underline;
`

const MENU = [
  { to: '/creator', icon: 'theme', title: '판매자 대시보드', desc: '내가 만든 테마의 판매량과 심사 상태' },
  { to: '/themes/mine', icon: 'shield', title: '테마 보관함', desc: '받은 테마 · 적용 · 기본으로 되돌리기' },
  { to: '/sites', icon: 'site', title: '내 웹 관리', desc: '사이트 목록 · 대표 사이트 정하기' },
  { to: '/settings', icon: 'settings', title: '설정', desc: '계정 · 알림 · 접근성 · 고객센터' },
]

function Profile() {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const myNewPosts = usePostStore((s) => s.myPosts)
  const myReposts = usePostStore((s) => s.myReposts)
  const allSites = useSiteStore((s) => s.mySites)
  const mainSiteId = useSiteStore((s) => s.mainSiteId)
  const appliedName = useThemeStore((s) => s.appliedName)
  const appliedId = useThemeStore((s) => s.appliedId)
  const [menuOpen, setMenuOpen] = useState(false)
  const follows = useFollows()
  const mode = useAuthStore((s) => s.mode)
  // posts: 내 글(예시 · 서버), reposts: 서버에 저장된 내 리포스트, pool: 리포스트 대상까지 찾을 전체 글
  const [result, setResult] = useState({ key: null, profile: null, posts: [], reposts: [], pool: [], users: {} })

  useEffect(() => {
    let ignore = false
    Promise.all([getUser(me.id), loadTimeline({ author: me.id })]).then(async ([profile, timeline]) => {
      const list = await getUsers()
      const users = Object.fromEntries(list.map((u) => [u.id, u]))
      if (!ignore) {
        setResult({ key: me.id, profile, posts: timeline.posts, reposts: timeline.reposts, pool: timeline.pool, users })
      }
    })
    return () => {
      ignore = true
    }
  }, [me.id])

  const sites = allSites.filter((s) => s.ownerId === me.id)
  const mainSite = pickMainSite(sites, mainSiteId)

  // 내 글 + 내가 리포스트한 글 (리포스트 대상은 전체 글에서 찾는다)
  // 서버 로그인이면 브라우저에 남은 데모 글은 빼고, 예시 글 리포스트만 브라우저 것을 쓴다
  const localPosts = mode === 'server' ? [] : myNewPosts
  const posts = [...localPosts, ...result.posts].filter((p) => p.authorId === me.id)
  const items = buildFeed(
    posts,
    [...myReposts.filter((r) => !isServerPost(r.postId)).map((r) => ({ ...r, userId: me.id })), ...result.reposts],
    [...localPosts, ...result.pool],
  )
  const myIds = new Set(posts.map((p) => p.id))
  const authorOf = (id) => (id === me.id ? me : result.users[id])
  const isDefaultTheme = appliedId === defaultTheme.id

  return (
    <>
      <ProfileHeader
        user={me}
        bio={me.bio ?? result.profile?.bio}
        site={mainSite}
        siteTo={mainSite ? `/sites/${mainSite.id}/edit` : undefined}
        emptyTo="/sites/new"
        badge={<PlanBadge />}
        action={
          <HeaderActions>
            <EditLink to="/settings/profile">프로필 편집</EditLink>
            <MenuButton type="button" aria-label="더 보기 메뉴" onClick={() => setMenuOpen(true)}>
              ⋯
            </MenuButton>
          </HeaderActions>
        }
        extra={
          <ThemeLine
            to={isDefaultTheme ? '/themes' : '/themes/mine'}
            aria-label={isDefaultTheme ? '기본 테마 사용 중, 테마 둘러보기' : `${appliedName} 테마 사용 중`}
          >
            🎨 <b>{appliedName}</b> 테마 사용 중
            <Icon name="back" size={14} />
          </ThemeLine>
        }
        stats={[
          ['팔로잉', follows.followingOf(me.id).length, `/users/${me.id}/follows?tab=following`],
          ['팔로워', follows.followersOf(me.id).length, `/users/${me.id}/follows?tab=followers`],
          ['글', posts.length],
          ['웹사이트', sites.length],
        ]}
      />

      <PostsTitle>글 · 리포스트</PostsTitle>
      {result.key === me.id && items.length === 0 && (
        <Empty>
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

      {menuOpen && (
        <BottomSheet label="더 보기 메뉴" onClose={() => setMenuOpen(false)}>
          <h2>더 보기</h2>
          {MENU.map((m) => (
            <MenuItem key={m.to} to={m.to}>
              <Icon name={m.icon} size={22} />
              <div>
                <strong>{m.title}</strong>
                <span>{m.desc}</span>
              </div>
            </MenuItem>
          ))}
          <LogoutButton
            type="button"
            onClick={async () => {
              await signOut()
              navigate('/login', { replace: true })
            }}
          >
            로그아웃
          </LogoutButton>
        </BottomSheet>
      )}
    </>
  )
}

export default Profile
