import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { applyTheme } from '../api/myThemes.js'
import { getThemesByIds } from '../api/themes.js'
import BackBar from '../components/BackBar.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import ThemePreview from '../components/ThemePreview.jsx'
import Toast from '../components/Toast.jsx'
import { useThemeStore } from '../store/useThemeStore.js'
import { defaultTheme } from '../themes/defaultTheme.js'

// 보관함 맨 위에 항상 있는 기본 테마 (마켓 테마와 같은 모양으로 맞춤)
const DEFAULT_ITEM = { id: defaultTheme.id, name: '기본 테마', official: true, design: defaultTheme }

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  padding-bottom: ${({ theme }) => theme.layout.space.lg};
`

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: 0 ${({ theme }) => theme.layout.space.md};
`

const SectionTitle = styled.h2`
  margin: ${({ theme }) => theme.layout.space.sm} 0 0;
  font-size: ${({ theme }) => theme.layout.fontSize.md};
  color: ${({ theme }) => theme.colors.subText};
`

const Current = styled.div`
  display: grid;
  grid-template-columns: 96px 1fr;
  gap: ${({ theme }) => theme.layout.space.md};
  align-items: center;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
`

const CurrentInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};

  small {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }

  strong {
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }
`

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const Item = styled.li`
  display: grid;
  grid-template-columns: 56px 1fr auto;
  gap: ${({ theme }) => theme.layout.space.md};
  align-items: center;
  padding: ${({ theme }) => theme.layout.space.sm};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  border: 1px solid
    ${({ $applied, theme }) => ($applied ? theme.colors.point : theme.colors.border)};
`

const ItemName = styled(Link)`
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-weight: 700;

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 400;
  }
`

const AppliedBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  font-weight: 700;
`

const SmallButton = styled(Button)`
  min-height: 36px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const Empty = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.lg};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  border: 1px dashed ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.subText};
  text-align: center;

  img {
    width: 72px;
    height: 72px;
  }

  p {
    margin: 0;
  }
`

const CreatorCard = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.md};
  margin: 0 ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};

  strong {
    display: block;
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  svg {
    flex-shrink: 0;
    transform: rotate(180deg);
    color: ${({ theme }) => theme.colors.subText};
  }
`

function MyThemes() {
  const ownedIds = useThemeStore((s) => s.ownedIds)
  const appliedId = useThemeStore((s) => s.appliedId)
  const appliedName = useThemeStore((s) => s.appliedName)
  const appliedDesign = useThemeStore((s) => s.appliedDesign)

  const idsKey = ownedIds.join(',')
  const [result, setResult] = useState({ key: null, themes: [] })
  const [toast, setToast] = useState('')
  const clearToast = useCallback(() => setToast(''), [])

  useEffect(() => {
    let ignore = false
    getThemesByIds(idsKey ? idsKey.split(',') : []).then((themes) => {
      if (!ignore) setResult({ key: idsKey, themes })
    })
    return () => {
      ignore = true
    }
  }, [idsKey])

  const loading = result.key !== idsKey
  const isDefault = appliedId === defaultTheme.id
  const items = [DEFAULT_ITEM, ...result.themes]

  // 적용 · 기본으로 되돌리기. 실패하면 안내만 띄운다
  const handleApply = async (theme) => {
    try {
      await applyTheme(theme)
      setToast(theme.id === defaultTheme.id ? '기본 테마로 되돌렸어요' : `'${theme.name}' 테마를 적용했어요`)
    } catch (error) {
      setToast(error.message)
    }
  }

  const handleReset = () => handleApply(defaultTheme)

  return (
    <Page>
      <BackBar title="내 테마 보관함" fallback="/themes" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>내 테마 보관함</h1>

      <Section>
        <Current>
          <ThemePreview design={appliedDesign ?? defaultTheme} size="small" />
          <CurrentInfo>
            <small>지금 적용 중</small>
            <strong>{isDefault ? '기본 테마' : appliedName}</strong>
            <SmallButton $variant="secondary" onClick={handleReset} disabled={isDefault}>
              기본 테마로 되돌리기
            </SmallButton>
          </CurrentInfo>
        </Current>
      </Section>

      <Section>
        <SectionTitle>받은 테마 {loading ? '' : `${result.themes.length}개`}</SectionTitle>
        <List>
          {items.map((t) => {
            const applied = t.id === appliedId
            return (
              <Item key={t.id} $applied={applied}>
                <ThemePreview design={t.design} size="mini" />
                <ItemName to={t.id === defaultTheme.id ? '/themes' : `/themes/${t.id}`}>
                  {t.name}
                  <span>{t.official ? '공식' : '크리에이터'}</span>
                </ItemName>
                {applied ? (
                  <AppliedBadge>
                    <Icon name="check" size={14} /> 적용 중
                  </AppliedBadge>
                ) : (
                  <SmallButton onClick={() => handleApply(t)}>적용</SmallButton>
                )}
              </Item>
            )
          })}
        </List>

        {!loading && result.themes.length === 0 && (
          <Empty>
            {appliedDesign?.character && <img src={appliedDesign.character} alt="" />}
            <p>아직 받은 테마가 없어요.</p>
            <Button as={Link} to="/themes">
              테마 마켓 둘러보기
            </Button>
          </Empty>
        )}
      </Section>

      <CreatorCard to="/creator">
        <div>
          <strong>내 테마를 만들어 팔아 보세요</strong>
          <span>판매자 대시보드에서 판매량과 심사 상태를 확인해요</span>
        </div>
        <Icon name="back" size={20} />
      </CreatorCard>

      <Toast message={toast} onDone={clearToast} />
    </Page>
  )
}

export default MyThemes
