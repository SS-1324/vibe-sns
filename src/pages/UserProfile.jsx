import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import styled from 'styled-components'
import { canOpenPage, getSitesByOwner, pagePath, pickMainSite, toSiteUrl } from '../api/sites.js'
import { loadUser } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import BottomSheet from '../components/BottomSheet.jsx'
import Button from '../components/Button.jsx'
import PlanBadge from '../components/PlanBadge.jsx'
import PostCard from '../components/PostCard.jsx'
import FollowButton from '../components/FollowButton.jsx'
import Icon from '../components/Icon.jsx'
import ProfileHeader from '../components/ProfileHeader.jsx'
import SitePreview from '../components/SitePreview.jsx'
import { LoadFailed, MoreButton, ServerNotice } from '../components/TimelineExtras.jsx'
import { useFollows } from '../hooks/useFollows.js'
import { useTimeline } from '../hooks/useTimeline.js'
import { useAuthStore } from '../store/useAuthStore.js'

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

// 사람이 바뀌면 화면을 새로 만든다 (앞 사람의 글 · 보던 위치가 섞이지 않게)
function UserProfile() {
  const { id } = useParams()
  return <UserProfileOf key={id} id={id} />
}

function UserProfileOf({ id }) {
  const me = useAuthStore((s) => s.user)
  const [siteOpen, setSiteOpen] = useState(false)
  const follows = useFollows()
  const [result, setResult] = useState({ key: null })
  const [attempt, setAttempt] = useState(0) // "다시 시도"를 누른 횟수
  const timeline = useTimeline({ author: id })

  useEffect(() => {
    let ignore = false
    Promise.all([loadUser(id), getSitesByOwner(id)])
      .then(([user, sites]) => {
        if (ignore) return
        setResult({
          key: id,
          user,
          sites,
        })
      })
      .catch(() => {
        if (!ignore) setResult({ key: id, user: null, sites: [], failed: true })
      })
    return () => {
      ignore = true
    }
  }, [id, attempt])

  // 내 아이디로 들어오면 내 프로필로
  if (id === me.id) return <Navigate to="/profile" replace />

  const loading = result.key !== id
  const user = loading ? null : result.user

  if (loading) return <BackBar title="프로필" fallback="/" />
  if (!user) {
    return (
      <>
        <BackBar title="프로필" fallback="/" />
        {result.failed ? (
          <LoadFailed onRetry={() => setAttempt(attempt + 1)} />
        ) : (
          <Notice>
            사용자를 찾을 수 없어요.
            <Link to="/">홈으로</Link>
          </Notice>
        )}
      </>
    )
  }

  // 남에게는 공개한 사이트만 보인다
  const mainSite = pickMainSite(result.sites.filter((s) => s.published), null)
  const items = timeline.items
  const authorOf = (userId) => (userId === me.id ? me : userId === id ? user : timeline.users[userId])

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
          ['글', timeline.postCount],
          ['웹사이트', result.sites.filter((s) => s.published).length],
        ]}
      />

      <PostsTitle>글 · 리포스트</PostsTitle>
      {timeline.loaded && !timeline.serverError && items.length === 0 && <Notice>아직 올린 글이 없어요.</Notice>}
      <ServerNotice message={timeline.serverError} />

      {items.map(({ key, post, repostedBy }) => (
        <PostCard
          key={key}
          itemKey={key}
          post={post}
          author={authorOf(post.authorId)}
          isMine={post.authorId === me.id}
          repostedBy={repostedBy ? authorOf(repostedBy) : null}
        />
      ))}

      <MoreButton timeline={timeline} />

      {siteOpen && mainSite && (
        <BottomSheet label={`${user.name}님의 메인 웹`} onClose={() => setSiteOpen(false)}>
          <h2>{mainSite.title}</h2>
          <Address>{toSiteUrl(mainSite.subdomain)}</Address>
          {canOpenPage(mainSite) && (
            <Button as="a" href={pagePath(mainSite.subdomain)} target="_blank" rel="noreferrer">
              페이지 열기
            </Button>
          )}
          <SitePreview site={mainSite} mode="mobile" />
          <Close type="button" onClick={() => setSiteOpen(false)}>
            닫기
          </Close>
        </BottomSheet>
      )}
    </>
  )
}

export default UserProfile
