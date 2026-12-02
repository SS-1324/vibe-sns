import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import styled from 'styled-components'
import { POST_LIMITS, getPost } from '../api/posts.js'
import { getUser } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import PostCard from '../components/PostCard.jsx'
import { usePostStore } from '../store/usePostStore.js'

// S4 게시물 상세: 글 전체, 사진 전부(최대 16장), 영상, 좋아요
const Meta = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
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

function PostDetail() {
  const { id } = useParams()
  const myPost = usePostStore((s) => s.myPosts.find((p) => p.id === id))
  const [result, setResult] = useState({ key: null, post: null, author: null })

  useEffect(() => {
    let ignore = false
    // 내가 쓴 글이면 store에서, 아니면 api에서
    const load = myPost ? Promise.resolve(myPost) : getPost(id)
    load.then(async (post) => {
      const author = post ? await getUser(post.authorId) : null
      if (!ignore) setResult({ key: id, post, author })
    })
    return () => {
      ignore = true
    }
  }, [id, myPost])

  const loading = result.key !== id
  const { post, author } = result

  return (
    <>
      <BackBar title="게시물" fallback="/" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        게시물 상세
      </h1>

      {!loading && !post && (
        <Notice>
          글을 찾을 수 없어요.
          <Link to="/">홈으로</Link>
        </Notice>
      )}

      {!loading && post && (
        <>
          <PostCard post={post} author={author} detail isMine={Boolean(myPost)} />
          <Meta>
            {post.video
              ? `영상 1개 (최대 ${POST_LIMITS.maxVideos}개)`
              : `사진 ${post.photos.length}장 (최대 ${POST_LIMITS.maxPhotos}장)`}{' '}
            · 글 {post.text.length}/{POST_LIMITS.maxText}자
          </Meta>
        </>
      )}
    </>
  )
}

export default PostDetail
