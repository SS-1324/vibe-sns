import { Link, NavLink, Outlet } from 'react-router-dom'
import styled, { css } from 'styled-components'
import Icon from '../components/Icon.jsx'
import NavIcon from '../components/NavIcon.jsx'
import { useUnreadNotifications } from '../hooks/useUnreadNotifications.js'
import { SIDE_ITEMS, TAB_ITEMS } from './navItems.js'

const wide = (styles) => css`
  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    ${styles}
  }
`

const Shell = styled.div`
  min-height: 100vh;

  ${wide(css`
    display: grid;
    grid-template-columns: 220px minmax(0, 600px);
    justify-content: center;
    gap: ${({ theme }) => theme.layout.space.xl};
  `)}
`

// ---------- 좌측 메뉴 (넓은 화면에서만) ----------
const SideNav = styled.nav`
  display: none;

  ${wide(css`
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.layout.space.xs};
    position: sticky;
    top: 0;
    height: 100vh;
    padding: ${({ theme }) => theme.layout.space.lg} 0;
  `)}
`

const Logo = styled(Link)`
  display: block;
  padding: ${({ theme }) => `${theme.layout.space.sm} ${theme.layout.space.md}`};
  margin-bottom: ${({ theme }) => theme.layout.space.md};
  font-size: ${({ theme }) => theme.layout.fontSize.lg};
  font-weight: 800;
  color: ${({ theme }) => theme.colors.point};
`

const SideLink = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  /* 메뉴가 9개라 세로 여백을 조금 줄인다 */
  padding: 12px ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.layout.fontSize.lg};

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }

  &.active {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

// ---------- 가운데 내용 ----------
const Main = styled.div`
  max-width: 600px;
  margin: 0 auto;
  min-height: 100vh;
  padding-bottom: calc(72px + env(safe-area-inset-bottom));
  border-left: 1px solid transparent;
  border-right: 1px solid transparent;

  ${wide(css`
    width: 100%;
    padding-bottom: 0;
    border-color: ${({ theme }) => theme.colors.border};
  `)}
`

const TopBar = styled.header`
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  background: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const TopLogo = styled(Logo)`
  margin: 0;
  padding: 0;

  ${wide(css`
    visibility: hidden;
  `)}
`

// 상단 바 오른쪽 (모바일): 테마 · 알림. 넓은 화면에서는 좌측 메뉴에 있으므로 숨긴다
const TopActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.xs};

  ${wide(css`
    display: none;
  `)}
`

// 안 읽은 알림 수 (99개가 넘으면 99+)
const Badge = styled.span`
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.background};
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 18px;
  text-align: center;

  ${({ $corner }) =>
    $corner &&
    css`
      position: absolute;
      top: 2px;
      right: 0;
    `}
`

const badgeText = (count) => (count > 99 ? '99+' : String(count))

const BellLink = styled(NavLink)`
  position: relative;
  display: flex;
  padding: ${({ theme }) => theme.layout.space.sm};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  color: ${({ theme }) => theme.colors.text};

  &.active {
    color: ${({ theme }) => theme.colors.point};
  }
`

// ---------- 하단 탭 (모바일에서만) ----------
const BottomTab = styled.nav`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10;
  display: flex;
  justify-content: center;
  padding-bottom: env(safe-area-inset-bottom);
  background: ${({ theme }) => theme.colors.background};
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  ${wide(css`
    display: none;
  `)}
`

const TabList = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  width: 100%;
  max-width: 600px;
`

const TabLink = styled(NavLink)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: ${({ theme }) => theme.layout.space.sm} 0;
  min-height: 64px;
  justify-content: center;
  color: ${({ theme }) => theme.colors.subText};
  font-size: 0.6875rem;

  &.active {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

function AppLayout() {
  const unread = useUnreadNotifications()
  const bellLabel = unread > 0 ? `알림, 안 읽은 알림 ${unread}개` : '알림'

  return (
    <Shell>
      <SideNav aria-label="주 메뉴">
        <Logo to="/">vibe-sns</Logo>
        {SIDE_ITEMS.map((item) => (
          <SideLink
            key={item.to}
            to={item.to}
            end={item.end}
            aria-label={item.to === '/notifications' ? bellLabel : undefined}
          >
            {({ isActive }) => (
              <>
                <NavIcon name={item.icon} active={isActive} />
                {item.label}
                {item.to === '/notifications' && unread > 0 && <Badge aria-hidden="true">{badgeText(unread)}</Badge>}
              </>
            )}
          </SideLink>
        ))}
      </SideNav>

      <Main>
        <TopBar>
          <TopLogo to="/">vibe-sns</TopLogo>
          <TopActions>
            <BellLink to="/themes" aria-label="테마">
              {({ isActive }) => <NavIcon name="theme" active={isActive} />}
            </BellLink>
            <BellLink to="/notifications" aria-label={bellLabel}>
              {({ isActive }) => (
                <>
                  <Icon name="bell" active={isActive} />
                  {unread > 0 && (
                    <Badge $corner aria-hidden="true">
                      {badgeText(unread)}
                    </Badge>
                  )}
                </>
              )}
            </BellLink>
          </TopActions>
        </TopBar>
        <Outlet />
      </Main>

      <BottomTab aria-label="하단 메뉴">
        <TabList>
          {TAB_ITEMS.map((item) => (
            <TabLink key={item.to} to={item.to} end={item.end}>
              {({ isActive }) => (
                <>
                  <NavIcon name={item.icon} active={isActive} />
                  {item.label}
                </>
              )}
            </TabLink>
          ))}
        </TabList>
      </BottomTab>
    </Shell>
  )
}

export default AppLayout
