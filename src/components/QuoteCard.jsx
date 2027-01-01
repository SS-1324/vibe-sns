import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getPost } from '../api/posts.js'
import { getUser, handleOf } from '../api/users.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { useRemovedPosts } from '../store/useRemovedPosts.js'
import TimeAgo from './TimeAgo.jsx'
import UserAvatar from './UserAvatar.jsx'

// 인용한 글을 작게 보여 주는 카드. linked이면 누를 때 원래 글 상세로 간다.
const Box = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.background};
  cursor: ${({ $linked }) => ($linked ? 'pointer' : 'default')};
  min-width: 0;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.point};
  }
`

const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  strong {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Text = styled.p`
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  line-height: 1.5;
  word-break: break-word;
`

const Media = styled.img`
  width: 100%;
  max-height: 140px;
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  object-fit: cover;
`

const Missing = styled(Box)`
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

function QuoteCard({ postId, linked = false }) {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const removed = useRemovedPosts((s) => s.ids.includes(postId))
  const [result, setResult] = useState({ key: null, post: null, author: null })

  useEffect(() => {
    let ignore = false
    getPost(postId)
      .then(async (post) => {
        const author = post ? await getUser(post.authorId) : null
        if (!ignore) setResult({ key: postId, post, author })
      })
      .catch(() => {
        if (!ignore) setResult({ key: postId, post: null, author: null, failed: true })
      })
    return () => {
      ignore = true
    }
  }, [postId])

  if (result.key !== postId) return <Missing>불러오는 중…</Missing>
  const { post, author } = result
  if (result.failed) return <Missing>인용한 글을 불러오지 못했어요.</Missing>
  if (!post || removed) return <Missing>삭제된 글이에요.</Missing>

  const open = (e) => {
    e.stopPropagation() // 바깥 카드(내 글 상세)로 번지지 않게
    navigate(`/posts/${post.id}`)
  }
  const handlers = linked
    ? {
        onClick: open,
        onKeyDown: (e) => e.key === 'Enter' && open(e),
        role: 'link',
        tabIndex: 0,
        'aria-label': `인용한 글: ${author?.name ?? post.authorId}님의 글 보기`,
      }
    : { 'aria-label': `인용할 글: ${author?.name ?? post.authorId}님의 글` }

  const media = post.photos?.[0] ?? post.video?.thumbnail

  return (
    <Box $linked={linked} {...handlers}>
      <Head>
        <UserAvatar src={author?.avatar} size={20} />
        <strong>{author?.name ?? post.authorId}</strong>
        <span>@{post.authorId === me?.id ? handleOf(me) : (handleOf(author) ?? post.authorId)}</span>
        <span>·</span>
        <span>
          <TimeAgo iso={post.createdAt} />
        </span>
      </Head>
      {post.text && <Text>{post.text}</Text>}
      {media && <Media src={media} alt="" />}
    </Box>
  )
}

export default QuoteCard
