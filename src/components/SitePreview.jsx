import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { loadTimeline } from '../api/posts.js'
import { toSiteUrl } from '../api/sites.js'
import SitePage from './SitePage.jsx'

// 웹페이지 미리보기: 브라우저 창 모양 틀 안에 실제 페이지(SitePage)를 그린다.
// mode: 'mobile'(좁은 폭) | 'web'(넓은 배치를 줄여서), editing: 비어 있는 블록 자리도 보여 준다
const Frame = styled.div`
  width: ${({ $mode }) => ($mode === 'mobile' ? '300px' : '100%')};
  max-width: 100%;
  margin: 0 auto;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ $mode }) => ($mode === 'mobile' ? '28px' : '12px')};
  overflow: hidden;
  font-size: ${({ $mode }) => ($mode === 'mobile' ? '13px' : '10px')};
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
  transition: width 0.25s ease;
`

const Chrome = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: #f1f0f5;
  border-bottom: 1px solid #e4e2ec;

  i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #d4d1de;
  }

  span {
    flex: 1;
    overflow: hidden;
    padding: 3px 10px;
    border-radius: 999px;
    background: #ffffff;
    color: #6b6880;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

function SitePreview({ site, mode = 'mobile', editing = false }) {
  const [posts, setPosts] = useState([])
  const showsPosts = Boolean(site.blocks?.some((b) => b.type === 'posts'))
  const { ownerId } = site

  useEffect(() => {
    if (!showsPosts) return
    let ignore = false
    loadTimeline({ author: ownerId }).then((timeline) => {
      if (!ignore) setPosts([...timeline.posts].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 3))
    })
    return () => {
      ignore = true
    }
  }, [showsPosts, ownerId])

  return (
    <Frame $mode={mode} data-mode={mode} role="group" aria-label={`${mode === 'mobile' ? '모바일' : '웹'} 미리보기`}>
      <Chrome>
        <i />
        <i />
        <i />
        <span>{toSiteUrl(site.subdomain)}</span>
      </Chrome>
      <SitePage site={site} posts={posts} wide={mode === 'web'} editing={editing} />
    </Frame>
  )
}

export default SitePreview
