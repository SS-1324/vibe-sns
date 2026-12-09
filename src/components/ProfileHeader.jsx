import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { toSiteUrl } from '../api/sites.js'
import { handleOf } from '../api/users.js'
import Icon from './Icon.jsx'
import UserAvatar from './UserAvatar.jsx'

// 프로필 머리 부분 (내 프로필 · 다른 사람 프로필 공통).
// 트위터의 헤더 이미지 자리에 "메인 웹"을 건다: 사이트 대표 이미지 + 제목 + 주소.
// 누르면 siteTo로 가거나(내 사이트 → 편집), onSiteClick을 부른다(다른 사람 사이트 → 미리보기).
// 사이트가 없으면 emptyTo가 있을 때만 "내 웹 만들기" 배너를, 아니면 빈 배너를 보여 준다.
const Banner = styled(Link)`
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  font: inherit;
  cursor: pointer;
  height: 160px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.surface};
  color: #ffffff;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* 글자가 어떤 사진 위에서도 읽히도록 아래쪽을 어둡게 */
  &::after {
    content: '';
    position: absolute;
    inset: 40% 0 0;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.6));
  }

  &:focus-visible {
    outline: 3px solid ${({ theme }) => theme.colors.point};
    outline-offset: -3px;
  }
`

const SiteText = styled.div`
  position: absolute;
  left: ${({ theme }) => theme.layout.space.md};
  right: ${({ theme }) => theme.layout.space.md};
  bottom: ${({ theme }) => theme.layout.space.sm};
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;

  em {
    padding: 1px 8px;
    border-radius: ${({ theme }) => theme.layout.radius.full};
    background: rgba(255, 255, 255, 0.25);
    font-size: 0.6875rem;
    font-style: normal;
    font-weight: 700;
  }

  strong {
    max-width: 60%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  span {
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    opacity: 0.9;
  }
`

const EmptyBanner = styled(Link)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 160px;
  border-bottom: 1px dashed ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.point};
  font-weight: 700;

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 400;
  }
`

const PlainBanner = styled.div`
  height: 160px;
  background: ${({ theme }) => theme.colors.surface};
`

const Body = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: 0 ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.md};
`

// 프로필 이미지가 배너 아래쪽에 반쯤 걸치도록 위로 끌어올린다
const Top = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-top: -44px;
`

const Ring = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  padding: 4px;
  border-radius: 50%;
  background: ${({ theme }) => theme.colors.background};
`

const Name = styled.div`
  h1 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.xl};
  }

  p {
    margin: 2px 0 0;
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Bio = styled.p`
  margin: 0;
  line-height: 1.5;
`

const Stats = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.layout.space.xs} ${({ theme }) => theme.layout.space.lg};
  margin: 0;
  padding: 0;
  list-style: none;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  b {
    margin-right: 4px;
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }

  a:hover {
    text-decoration: underline;
  }
`

function MainSiteBanner({ site, siteTo, onSiteClick, emptyTo }) {
  if (site) {
    // 링크 대신 버튼으로 쓸 때는 styled-components의 as로 태그만 바꾼다
    const linkProps = onSiteClick ? { as: 'button', type: 'button', onClick: onSiteClick } : { to: siteTo }
    return (
      <Banner {...linkProps} aria-label={`메인 웹 ${site.title || '제목 없는 사이트'} 열기`}>
        {site.coverImage && <img src={site.coverImage} alt="" />}
        <SiteText>
          <em>{site.published ? '메인 웹' : '메인 웹 · 작성 중'}</em>
          <strong>{site.title || '제목 없는 사이트'}</strong>
          <span>{toSiteUrl(site.subdomain)}</span>
        </SiteText>
      </Banner>
    )
  }
  if (emptyTo) {
    return (
      <EmptyBanner to={emptyTo}>
        <Icon name="site" size={28} />내 웹 만들기
        <span>만든 사이트가 프로필 맨 위에 걸려요</span>
      </EmptyBanner>
    )
  }
  return <PlainBanner aria-hidden="true" />
}

// user: { id, name, avatar }, badge: 이름 옆 배지, action: 오른쪽 위 버튼(⋯ 메뉴 등), extra: 소개 아래 한 줄
// stats: [[이름, 숫자, 누르면 갈 주소(선택)], ...]
function ProfileHeader({ user, bio, site, siteTo, onSiteClick, emptyTo, badge, action, extra, stats }) {
  return (
    <>
      <MainSiteBanner site={site} siteTo={siteTo} onSiteClick={onSiteClick} emptyTo={emptyTo} />
      <Body>
        <Top>
          <Ring>
            <UserAvatar src={user.avatar} size={80} />
          </Ring>
          {action}
        </Top>
        <Name>
          <h1>
            {user.name} {badge}
          </h1>
          <p>@{handleOf(user)}</p>
        </Name>
        {bio && <Bio>{bio}</Bio>}
        {extra}
        {stats && (
          <Stats aria-label="활동">
            {stats.map(([label, value, to]) => (
              <li key={label}>
                {to ? (
                  <Link to={to}>
                    <b>{value}</b>
                    {label}
                  </Link>
                ) : (
                  <>
                    <b>{value}</b>
                    {label}
                  </>
                )}
              </li>
            ))}
          </Stats>
        )}
      </Body>
    </>
  )
}

export default ProfileHeader
