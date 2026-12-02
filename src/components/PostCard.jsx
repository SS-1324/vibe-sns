import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import LikeButton from './LikeButton.jsx'
import PhotoGrid, { VideoThumb } from './PhotoGrid.jsx'
import TimeAgo from './TimeAgo.jsx'

// 피드의 게시물 카드. 누르면 상세(/posts/:id)로 간다. 상세에서는 detail=true로 전체를 보여 준다.
const Article = styled.article`
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  cursor: ${({ $clickable }) => ($clickable ? 'pointer' : 'default')};
  transition: background 0.15s;

  &:hover {
    background: ${({ $clickable, theme }) => ($clickable ? theme.colors.surface : 'transparent')};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.point};
    outline-offset: -2px;
  }
`

const Avatar = styled.img`
  width: 44px;
  height: 44px;
  border-radius: 50%;
`

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  min-width: 0;
`

const Head = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  white-space: nowrap;

  strong {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const Text = styled.p`
  margin: 0;
  font-size: ${({ $detail, theme }) => ($detail ? theme.layout.fontSize.lg : theme.layout.fontSize.md)};
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
`

const Mine = styled.span`
  padding: 0 6px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint} !important;
  font-size: 10px !important;
  font-weight: 700;
`

function PostCard({ post, author, detail = false, isMine = false }) {
  const navigate = useNavigate()
  const open = () => navigate(`/posts/${post.id}`)

  const clickable = !detail
  const handlers = clickable
    ? {
        onClick: open,
        onKeyDown: (e) => e.key === 'Enter' && open(),
        role: 'link',
        tabIndex: 0,
        'aria-label': `${author?.name ?? post.authorId}님의 글 보기`,
      }
    : {}

  return (
    <Article $clickable={clickable} {...handlers}>
      <Avatar src={author?.avatar} alt="" />
      <Body>
        <Head>
          <strong>{author?.name ?? post.authorId}</strong>
          <span>@{post.authorId}</span>
          <span>·</span>
          <span>
            <TimeAgo iso={post.createdAt} />
          </span>
          {isMine && <Mine>내 글</Mine>}
        </Head>
        {post.text && <Text $detail={detail}>{post.text}</Text>}
        <PhotoGrid photos={post.photos} max={detail ? 16 : 4} />
        {post.video && <VideoThumb video={post.video} />}
        <div>
          <LikeButton count={post.likes} />
        </div>
      </Body>
    </Article>
  )
}

export default PostCard
