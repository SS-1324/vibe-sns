import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { handleOf, toProfilePath } from '../api/users.js'
import { useAuthStore } from '../store/useAuthStore.js'
import Icon from './Icon.jsx'
import LikeButton from './LikeButton.jsx'
import PhotoGrid, { VideoThumb } from './PhotoGrid.jsx'
import PostMenu from './PostMenu.jsx'
import QuoteCard from './QuoteCard.jsx'
import RepostButton from './RepostButton.jsx'
import ShareButton from './ShareButton.jsx'
import TimeAgo from './TimeAgo.jsx'
import UserAvatar from './UserAvatar.jsx'

// 피드의 게시물 카드. 누르면 상세(/posts/:id)로 간다. 상세에서는 detail=true로 전체를 보여 준다.
// repostedBy: 리포스트한 사람(위에 "○○님이 리포스트함" 줄), post.quoteOf: 인용한 글이 있으면 인용 카드를 붙인다.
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

// 아이콘은 프로필 이미지 열 오른쪽 끝에, 글자는 본문 열에 맞춘다
const RepostLine = styled.p`
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: 44px 1fr;
  gap: ${({ theme }) => theme.layout.space.md};
  align-items: center;
  margin: 0 0 -6px;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;

  svg {
    justify-self: end;
  }
`

const Actions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.lg};
`

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  min-width: 0;
`

// 이름·프로필 이미지 링크: 누르면 그 사람 프로필로 (카드 클릭 = 상세 이동으로 번지지 않게 막는다)
const ProfileLink = styled(Link)`
  display: flex;
  min-width: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};

  &:hover strong {
    text-decoration: underline;
  }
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
  font-size: 0.625rem !important;
  font-weight: 700;
`

// itemKey: 목록에서 이 칸의 이름 (뒤로 왔을 때 보던 자리를 찾는 데 쓴다), onDeleted: 내 글을 지운 뒤 할 일
function PostCard({ post, author, detail = false, isMine = false, repostedBy = null, itemKey, onDeleted }) {
  const navigate = useNavigate()
  const me = useAuthStore((s) => s.user)
  const meId = me?.id
  const open = () => navigate(`/posts/${post.id}`)
  const stop = (e) => e.stopPropagation()
  const authorPath = toProfilePath(post.authorId, meId)
  const authorName = author?.name ?? post.authorId

  const clickable = !detail
  const handlers = clickable
    ? {
        onClick: open,
        onKeyDown: (e) => e.key === 'Enter' && open(),
        role: 'link',
        tabIndex: 0,
        'aria-label': `${authorName}님의 글 보기`,
      }
    : {}

  return (
    <Article $clickable={clickable} data-item={itemKey} {...handlers}>
      {repostedBy && (
        <RepostLine>
          <Icon name="repost" size={16} />
          <span>
            <Link to={toProfilePath(repostedBy.id, meId)} onClick={stop} onKeyDown={stop}>
              {repostedBy.name ?? repostedBy.id}
            </Link>
            님이 리포스트함
          </span>
        </RepostLine>
      )}
      <ProfileLink to={authorPath} onClick={stop} onKeyDown={stop} aria-label={`${authorName}님 프로필`}>
        <UserAvatar src={author?.avatar} size={44} />
      </ProfileLink>
      <Body>
        <Head>
          <ProfileLink to={authorPath} onClick={stop} onKeyDown={stop}>
            <strong>{authorName}</strong>
          </ProfileLink>
          <span>@{post.authorId === me?.id ? handleOf(me) : (handleOf(author) ?? post.authorId)}</span>
          <span>·</span>
          <span>
            <TimeAgo iso={post.createdAt} />
          </span>
          {isMine && <Mine>내 글</Mine>}
          {isMine && <PostMenu post={post} onDeleted={onDeleted} />}
        </Head>
        {post.text && <Text $detail={detail}>{post.text}</Text>}
        <PhotoGrid photos={post.photos} max={detail ? 16 : 4} />
        {post.video && <VideoThumb video={post.video} />}
        {post.quoteOf && <QuoteCard postId={post.quoteOf} linked />}
        <Actions>
          <RepostButton post={post} />
          <LikeButton post={post} />
          <ShareButton post={post} />
        </Actions>
      </Body>
    </Article>
  )
}

export default PostCard
