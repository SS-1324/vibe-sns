import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import styled from 'styled-components'
import { buildFeed } from '../api/feed.js'
import { loadTimeline } from '../api/posts.js'
import { getSitesByOwner, pickMainSite, toSiteUrl } from '../api/sites.js'
import { getTemplates } from '../api/templates.js'
import { getUser, getUsers } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import BottomSheet from '../components/BottomSheet.jsx'
import PlanBadge from '../components/PlanBadge.jsx'
import PostCard from '../components/PostCard.jsx'
import FollowButton from '../components/FollowButton.jsx'
import Icon from '../components/Icon.jsx'
import ProfileHeader from '../components/ProfileHeader.jsx'
import SitePreview from '../components/SitePreview.jsx'
import { useFollows } from '../hooks/useFollows.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePostStore } from '../store/usePostStore.js'

// S17 다른 사람 프로필: 내 프로필(S13)과 같은 머리 구조(헤더 = 그 사람의 메인 웹) + 그 사람의 글·리포스트.
// 메인 웹 배너를 누르면 그 사이트를 웹 모드 미리보기로 보여 준다 (남의 사이트는 편집할 수 없으므로).
const PostsTitle = styled.h2`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md} 0;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.layout.fontSize.md};
`

const Notice = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  align-items: flex-start;
  padding: ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const Address = styled.p`
  color: ${({ theme }) => theme.colors.point} !important;
  font-weight: 700;
`

// 오른쪽 위: DM 보내기 + 팔로우
const Actions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.xs};
`

const DmLink = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 50%;
  color: ${({ theme }) => theme.colors.text};
`

const FollowsYou = styled.span`
  align-self: flex-start;
  padding: 1px 8px;
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};
  font-size: 0.75rem;
`

const Close = styled.button`
  min-height: 44px;
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font-weight: 700;
`

function UserProfile() {
  const { id } = useParams()
  const me = useAuthStore((s) => s.user)
  const myPosts = usePostStore((s) => s.myPosts)
  const [siteOpen, setSiteOpen] = useState(false)
  const follows = useFollows()
  const [result, setResult] = useState({ key: null })

  useEffect(() => {
    let ignore = false
    // 서버 회원(m-…)이면 그 사람의 서버 글 · 리포스트를, 예시 사용자면 예시 글을 불러온다
    Promise.all([getUser(id), loadTimeline({ author: id }), getSitesByOwner(id), getTemplates()]).then(
      async ([user, timeline, sites, templates]) => {
        const users = await getUsers()
        if (ignore) return
        setResult({
          key: id,
          users: { ...Object.fromEntries(users.map((u) => [u.id, u])), ...(user ? { [id]: user } : {}) },
          posts: timeline.posts,
          pool: timeline.pool,
          reposts: timeline.reposts,
          sites,
          kinds: Object.fromEntries(templates.map((t) => [t.id, t.kind])),
        })
      },
    )
    return () => {
      ignore = true
    }
  }, [id])

  // 내 아이디로 들어오면 내 프로필로
  if (id === me.id) return <Navigate to="/profile" replace />

  const loading = result.key !== id
  const user = loading ? null : result.users[id]

  if (loading) return <BackBar title="프로필" fallback="/" />
  if (!user) {
    return (
      <>
        <BackBar title="프로필" fallback="/" />
        <Notice>
          사용자를 찾을 수 없어요.
          <Link to="/">홈으로</Link>
        </Notice>
      </>
    )
  }

  // 남에게는 공개한 사이트만 보인다
  const mainSite = pickMainSite(result.sites.filter((s) => s.published), null)
  // 리포스트 대상에는 내가 쓴 글도 있을 수 있어서 내 글까지 함께 찾는다
  const pool = [...myPosts, ...result.pool]
  const theirPosts = result.posts.filter((p) => p.authorId === id)
  const theirReposts = result.reposts.filter((r) => r.userId === id)
  const items = buildFeed(theirPosts, theirReposts, pool)
  const authorOf = (userId) => (userId === me.id ? me : result.users[userId])

  return (
    <>
      <BackBar title={user.name} fallback="/" />
      <ProfileHeader
        user={user}
        bio={user.bio}
        site={mainSite}
        onSiteClick={() => setSiteOpen(true)}
        badge={<PlanBadge plan={user.plan} />}
        action={
          <Actions>
            <DmLink to={`/messages/${user.id}`} aria-label={`${user.name}님에게 DM 보내기`}>
              <Icon name="dm" size={18} />
            </DmLink>
            <FollowButton userId={user.id} name={user.name} />
          </Actions>
        }
        extra={follows.followsMe(user.id) && <FollowsYou>나를 팔로우해요</FollowsYou>}
        stats={[
          ['팔로잉', follows.followingOf(user.id).length, `/users/${user.id}/follows?tab=following`],
          ['팔로워', follows.followersOf(user.id).length, `/users/${user.id}/follows?tab=followers`],
          ['글', theirPosts.length],
          ['웹사이트', result.sites.filter((s) => s.published).length],
        ]}
      />

      <PostsTitle>글 · 리포스트</PostsTitle>
      {items.length === 0 && <Notice>아직 올린 글이 없어요.</Notice>}
      {items.map(({ key, post, repostedBy }) => (
        <PostCard
          key={key}
          post={post}
          author={authorOf(post.authorId)}
          isMine={post.authorId === me.id}
          repostedBy={repostedBy ? authorOf(repostedBy) : null}
        />
      ))}

      {siteOpen && mainSite && (
        <BottomSheet label={`${user.name}님의 메인 웹`} onClose={() => setSiteOpen(false)}>
          <h2>{mainSite.title}</h2>
          <Address>{toSiteUrl(mainSite.subdomain)}</Address>
          <SitePreview site={mainSite} kind={result.kinds[mainSite.templateId] ?? mainSite.templateId} mode="web" />
          <Close type="button" onClick={() => setSiteOpen(false)}>
            닫기
          </Close>
        </BottomSheet>
      )}
    </>
  )
}

export default UserProfile
