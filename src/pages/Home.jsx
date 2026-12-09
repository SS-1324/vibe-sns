import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import styled, { useTheme } from 'styled-components'
import { buildFeed } from '../api/feed.js'
import { getPosts, getReposts } from '../api/posts.js'
import { getUsers } from '../api/users.js'
import Icon from '../components/Icon.jsx'
import PostCard from '../components/PostCard.jsx'
import Toast from '../components/Toast.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useFollows } from '../hooks/useFollows.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { usePostStore } from '../store/usePostStore.js'

// S3 홈 피드: 내가 쓴 글·내 리포스트(store) + mock 게시물·리포스트를 최신순으로
// 맨 위 탭: 추천(전체) | 팔로잉(내가 팔로우한 사람 + 나의 글·리포스트만). 탭은 주소(?feed=following)에 담는다.
const FeedTabs = styled.div`
  position: sticky;
  top: 56px;
  z-index: 5;
  display: flex;
  background: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const FeedTab = styled.button`
  flex: 1;
  min-height: 44px;
  border: 0;
  border-bottom: 3px solid ${({ $on, theme }) => ($on ? theme.colors.point : 'transparent')};
  background: transparent;
  color: ${({ $on, theme }) => ($on ? theme.colors.text : theme.colors.subText)};
  font: inherit;
  font-weight: 700;
`

const EmptyFollowing = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  text-align: center;
  line-height: 1.6;

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

const HiddenTitle = styled.h1`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
`

const Prompt = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  img {
    width: 44px;
    height: 44px;
    border-radius: 50%;
  }

  span {
    flex: 1;
    padding: 12px ${({ theme }) => theme.layout.space.md};
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Fab = styled(Link)`
  position: fixed;
  right: ${({ theme }) => theme.layout.space.md};
  bottom: calc(80px + env(safe-area-inset-bottom));
  z-index: 15;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  /* 테마가 글쓰기 버튼 이미지를 주면 이미지가 버튼 전체를 채운다 (크기·위치는 고정) */
  background: ${({ $image, theme }) => ($image ? 'transparent' : theme.colors.point)};
  color: ${({ theme }) => theme.colors.onPoint};
  box-shadow: ${({ $image }) => ($image ? 'none' : '0 8px 20px rgba(0, 0, 0, 0.2)')};
  filter: ${({ $image }) => ($image ? 'drop-shadow(0 6px 10px rgba(0, 0, 0, 0.25))' : 'none')};

  img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  transition: transform 0.15s;

  &:active {
    transform: scale(0.94);
  }

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    /* 가운데 본문 열(600px)의 오른쪽 아래 */
    right: calc(50% - 426px + ${({ theme }) => theme.layout.space.md});
    bottom: ${({ theme }) => theme.layout.space.lg};
  }
`

const Skeleton = styled.div`
  height: 140px;
  margin: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
`

function Home() {
  const location = useLocation()
  const navigate = useNavigate()
  const theme = useTheme()
  const [params, setParams] = useSearchParams()
  const onlyFollowing = params.get('feed') === 'following'
  const follows = useFollows()
  const me = useAuthStore((s) => s.user)
  const myPosts = usePostStore((s) => s.myPosts)
  const myReposts = usePostStore((s) => s.myReposts)
  const [feed, setFeed] = useState(null)
  const [reposts, setReposts] = useState([])
  const [users, setUsers] = useState({})
  // 글쓰기에서 넘어올 때 전달된 안내 문구 ("게시했어요")
  const [toast, setToast] = useState(location.state?.toast ?? '')
  const clearToast = useCallback(() => setToast(''), [])

  useEffect(() => {
    Promise.all([getPosts(), getReposts(), getUsers()]).then(([posts, others, list]) => {
      setFeed(posts)
      setReposts(others)
      setUsers(Object.fromEntries(list.map((u) => [u.id, u])))
    })
  }, [])

  // 안내 문구는 한 번만: 새로고침 때 다시 뜨지 않도록 주소 기록의 state를 비운다
  useEffect(() => {
    if (location.state?.toast) navigate('.', { replace: true, state: null })
  }, [location.state, navigate])

  const myIds = new Set(myPosts.map((p) => p.id))
  const all = feed
    ? buildFeed(
        [...myPosts, ...feed],
        [...myReposts.map((r) => ({ ...r, userId: me.id })), ...reposts],
      )
    : []
  // 팔로잉 탭: 글쓴이 또는 리포스트한 사람이 나이거나 내가 팔로우한 사람인 항목만
  const visible = new Set([me.id, ...follows.followingOf(me.id)])
  const items = onlyFollowing ? all.filter((it) => visible.has(it.repostedBy ?? it.post.authorId)) : all

  return (
    <>
      <HiddenTitle>홈 피드</HiddenTitle>

      <FeedTabs role="tablist" aria-label="피드 종류">
        {[
          ['all', '추천'],
          ['following', '팔로잉'],
        ].map(([id, label]) => (
          <FeedTab
            key={id}
            type="button"
            role="tab"
            aria-selected={(id === 'following') === onlyFollowing}
            $on={(id === 'following') === onlyFollowing}
            onClick={() => setParams(id === 'following' ? { feed: 'following' } : {}, { replace: true })}
          >
            {label}
          </FeedTab>
        ))}
      </FeedTabs>

      <Prompt to="/compose" aria-label="글쓰기">
        <UserAvatar src={me?.avatar} size={44} />
        <span>오늘 무엇을 보여 줄까요?</span>
      </Prompt>

      {!feed && [0, 1, 2].map((i) => <Skeleton key={i} />)}

      {feed && onlyFollowing && follows.followingOf(me.id).length === 0 && (
        <EmptyFollowing>
          아직 팔로우한 사람이 없어요.
          <br />
          <Link to="/search">검색에서 사람 찾기</Link>
        </EmptyFollowing>
      )}

      {items.map(({ key, post, repostedBy }) => (
        <PostCard
          key={key}
          post={post}
          author={users[post.authorId]}
          isMine={myIds.has(post.id)}
          repostedBy={repostedBy ? (users[repostedBy] ?? { id: repostedBy }) : null}
        />
      ))}

      <Fab to="/compose" aria-label="새 글 쓰기" $image={Boolean(theme.composeButton)}>
        {theme.composeButton ? <img src={theme.composeButton} alt="" /> : <Icon name="create" size={26} />}
      </Fab>

      <Toast message={toast} onDone={clearToast} />
    </>
  )
}

export default Home
