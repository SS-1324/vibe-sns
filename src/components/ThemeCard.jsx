import { Link } from 'react-router-dom'
import styled from 'styled-components'
import Price from './Price.jsx'
import ThemePreview from './ThemePreview.jsx'

const Card = styled(Link)`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
  transition: transform 0.15s ease, box-shadow 0.15s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.point};
    outline-offset: 2px;
  }
`

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 ${({ theme }) => theme.layout.space.xs} ${({ theme }) => theme.layout.space.xs};
`

const Name = styled.strong`
  font-size: ${({ theme }) => theme.layout.fontSize.md};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const Creator = styled.span`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.xs};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  overflow: hidden;
  white-space: nowrap;
`

const OfficialBadge = styled.span`
  padding: 0 6px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
  font-size: 0.625rem;
  font-weight: 700;
  line-height: 1.6;
`

const Status = styled.span`
  position: absolute;
  top: calc(${({ theme }) => theme.layout.space.sm} + 8px);
  left: calc(${({ theme }) => theme.layout.space.sm} + 8px);
  padding: 2px 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $applied, theme }) => ($applied ? theme.colors.point : theme.colors.text)};
  color: ${({ $applied, theme }) => ($applied ? theme.colors.onPoint : theme.colors.background)};
  font-size: 0.6875rem;
  font-weight: 700;
`

function ThemeCard({ theme, creatorName, applied, owned }) {
  return (
    <Card to={`/themes/${theme.id}`} aria-label={`${theme.name} 테마 보기`}>
      <ThemePreview design={theme.design} />
      {(applied || owned) && <Status $applied={applied}>{applied ? '적용 중' : '보유'}</Status>}
      <Body>
        <Name>{theme.name}</Name>
        <Creator>
          {theme.official ? <OfficialBadge>공식</OfficialBadge> : `@${creatorName ?? theme.creatorId}`}
        </Creator>
        <Price value={theme.price} />
      </Body>
    </Card>
  )
}

export default ThemeCard
