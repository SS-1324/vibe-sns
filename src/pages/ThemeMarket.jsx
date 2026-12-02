import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import styled, { keyframes } from 'styled-components'
import { THEME_CATEGORIES, getMarketThemes } from '../api/themes.js'
import { getUsers } from '../api/users.js'
import ThemeCard from '../components/ThemeCard.jsx'
import { useThemeStore } from '../store/useThemeStore.js'

const SORTS = [
  { id: 'popular', label: '인기순' },
  { id: 'newest', label: '최신순' },
]

const Page = styled.section`
  padding: ${({ theme }) => theme.layout.space.md};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
`

const Hero = styled.header`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.md};
`

const Title = styled.h1`
  margin: 0;
  font-size: ${({ theme }) => theme.layout.fontSize.xl};
`

const Motto = styled.p`
  margin: 2px 0 0;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const MineLink = styled(Link)`
  flex-shrink: 0;
  padding: ${({ theme }) => `${theme.layout.space.sm} ${theme.layout.space.md}`};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  border: 1px solid ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

// 카테고리 탭: 좁은 화면에서는 이 줄 안에서만 가로로 밀린다 (페이지 가로 스크롤 없음)
const Chips = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.sm};
  overflow-x: auto;
  margin: 0 -${({ theme }) => theme.layout.space.md};
  padding: 0 ${({ theme }) => theme.layout.space.md};
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`

const Chip = styled.button`
  flex-shrink: 0;
  padding: ${({ theme }) => `${theme.layout.space.sm} ${theme.layout.space.md}`};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  border: 1px solid
    ${({ $active, theme }) => ($active ? theme.colors.point : theme.colors.border)};
  background: ${({ $active, theme }) => ($active ? theme.colors.point : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.colors.onPoint : theme.colors.text)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: ${({ $active }) => ($active ? 700 : 500)};
  transition: background 0.15s, color 0.15s;
`

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const SortGroup = styled.div`
  display: flex;
  gap: 2px;
  padding: 2px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.surface};
`

const SortButton = styled.button`
  padding: 4px 12px;
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ $active, theme }) => ($active ? theme.colors.background : 'transparent')};
  color: ${({ $active, theme }) => ($active ? theme.colors.text : theme.colors.subText)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: ${({ $active }) => ($active ? 700 : 500)};
  box-shadow: ${({ $active }) => ($active ? '0 1px 3px rgba(0,0,0,0.08)' : 'none')};
`

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.layout.space.md} 12px;
`

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`

const Skeleton = styled.div`
  aspect-ratio: 3 / 5;
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
  animation: ${pulse} 1.2s ease-in-out infinite;
`

const Empty = styled.p`
  grid-column: 1 / -1;
  padding: ${({ theme }) => theme.layout.space.xl} 0;
  text-align: center;
  color: ${({ theme }) => theme.colors.subText};
`

const isValid = (list, id) => list.some((item) => item.id === id)

function ThemeMarket() {
  const [params, setParams] = useSearchParams()
  const category = isValid(THEME_CATEGORIES, params.get('category')) ? params.get('category') : 'all'
  const sort = isValid(SORTS, params.get('sort')) ? params.get('sort') : 'popular'
  const queryKey = `${category}:${sort}`

  // 결과에 어떤 조건(key)으로 받은 것인지 같이 저장 → 조건이 바뀌면 자동으로 "불러오는 중"
  const [result, setResult] = useState({ key: null, themes: [] })
  const [creators, setCreators] = useState({})
  const appliedId = useThemeStore((s) => s.appliedId)
  const ownedIds = useThemeStore((s) => s.ownedIds)

  useEffect(() => {
    let ignore = false
    getMarketThemes({ category, sort }).then((themes) => {
      if (!ignore) setResult({ key: queryKey, themes })
    })
    return () => {
      ignore = true
    }
  }, [category, sort, queryKey])

  useEffect(() => {
    getUsers().then((users) => setCreators(Object.fromEntries(users.map((u) => [u.id, u.name]))))
  }, [])

  const loading = result.key !== queryKey

  const update = (changes) => setParams({ category, sort, ...changes }, { replace: true })

  return (
    <Page>
      <Hero>
        <div>
          <Title>테마 마켓</Title>
          <Motto>내 SNS를 내 취향의 UI로!</Motto>
        </div>
        <MineLink to="/themes/mine">내 보관함</MineLink>
      </Hero>

      <Chips role="tablist" aria-label="테마 카테고리">
        {THEME_CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            role="tab"
            aria-selected={c.id === category}
            $active={c.id === category}
            onClick={() => update({ category: c.id })}
          >
            {c.label}
          </Chip>
        ))}
      </Chips>

      <Toolbar>
        <span>{loading ? '불러오는 중…' : `${result.themes.length}개`}</span>
        <SortGroup role="group" aria-label="정렬">
          {SORTS.map((s) => (
            <SortButton
              key={s.id}
              aria-pressed={s.id === sort}
              $active={s.id === sort}
              onClick={() => update({ sort: s.id })}
            >
              {s.label}
            </SortButton>
          ))}
        </SortGroup>
      </Toolbar>

      <Grid aria-busy={loading}>
        {loading
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} />)
          : result.themes.map((t) => (
              <ThemeCard
                key={t.id}
                theme={t}
                creatorName={creators[t.creatorId]}
                applied={t.id === appliedId}
                owned={ownedIds.includes(t.id)}
              />
            ))}
        {!loading && result.themes.length === 0 && <Empty>이 카테고리에는 아직 테마가 없어요.</Empty>}
      </Grid>
    </Page>
  )
}

export default ThemeMarket
