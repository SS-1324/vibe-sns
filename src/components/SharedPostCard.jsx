import { Link } from 'react-router-dom'
import styled from 'styled-components'
import UserAvatar from './UserAvatar.jsx'

// DM 안에 들어가는 공유된 글 카드. 누르면 원래 글로 간다.
// post가 null이면 지워진 글, false면 불러오지 못한 글, undefined면 아직 불러오는 중.
const Card = styled(Link)`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.xs};
  width: 240px;
  max-width: 100%;
  padding: ${({ theme }) => theme.layout.space.sm};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};

  &:hover {
    border-color: ${({ theme }) => theme.colors.point};
  }
`

const Who = styled.span`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.xs};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const Body = styled.p`
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  line-height: 1.5;
  word-break: break-word;
`

const Thumb = styled.img`
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: ${({ theme }) => theme.layout.radius.md};
`

const Missing = styled.span`
  display: block;
  padding: ${({ theme }) => theme.layout.space.sm};
  border: 1px dashed ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

function SharedPostCard({ post, author }) {
  if (post === undefined) return <Missing>불러오는 중…</Missing>
  if (post === false) return <Missing>글을 불러오지 못했어요.</Missing>
  if (!post) return <Missing>삭제된 글이에요.</Missing>
  const thumb = post.photos?.[0] ?? post.video?.thumbnail
  return (
    <Card to={`/posts/${post.id}`} aria-label={`${author?.name ?? post.authorId}님의 글 보기`}>
      <Who>
        <UserAvatar src={author?.avatar} size={22} />
        {author?.name ?? post.authorId}
      </Who>
      {thumb && <Thumb src={thumb} alt="" />}
      {post.text && <Body>{post.text}</Body>}
    </Card>
  )
}

export default SharedPostCard
