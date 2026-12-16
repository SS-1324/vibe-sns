import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import styled, { keyframes } from 'styled-components'
import { acquireTheme, applyTheme } from '../api/myThemes.js'
import { getTheme } from '../api/themes.js'
import { getUser } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import Button from '../components/Button.jsx'
import ExampleTag from '../components/ExampleTag.jsx'
import Icon from '../components/Icon.jsx'
import Price from '../components/Price.jsx'
import ThemeChanges from '../components/ThemeChanges.jsx'
import ThemePreview from '../components/ThemePreview.jsx'
import Toast from '../components/Toast.jsx'
import { useThemeStore } from '../store/useThemeStore.js'

const won = new Intl.NumberFormat('ko-KR')

// ---------- 스타일 ----------
const Page = styled.div`
  padding-bottom: ${({ $previewing }) => ($previewing ? '96px' : '0')};
`

const Stage = styled.div`
  margin: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.lg} 0;
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
  display: flex;
  justify-content: center;
`

const PreviewBox = styled.div`
  width: min(260px, 70%);
`

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: 0 ${({ theme }) => theme.layout.space.md} ${({ theme }) => theme.layout.space.lg};
`

const Name = styled.h1`
  margin: 0;
  font-size: ${({ theme }) => theme.layout.fontSize.xl};
`

const Meta = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.sm};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const OfficialBadge = styled.span`
  padding: 1px 8px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
  font-size: 0.6875rem;
  font-weight: 700;
`

const Description = styled.p`
  margin: 0;
  line-height: 1.6;
`

const Actions = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: ${({ theme }) => theme.layout.space.sm};
`

const SubTitle = styled.h2`
  margin: ${({ theme }) => theme.layout.space.sm} 0 0;
  font-size: ${({ theme }) => theme.layout.fontSize.md};
`

const Safety = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.point};

  svg {
    flex-shrink: 0;
  }

  strong {
    display: block;
    color: ${({ theme }) => theme.colors.text};
  }

  p {
    margin: 2px 0 0;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    line-height: 1.5;
  }
`

const Notice = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
`

const slideUp = keyframes`
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
`

// 미리보기 중일 때 화면 아래에 뜨는 띠 (하단 탭 위)
const PreviewBanner = styled.div`
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(65px + env(safe-area-inset-bottom));
  z-index: 20;
  display: flex;
  justify-content: center;
  padding: ${({ theme }) => theme.layout.space.sm};
  animation: ${slideUp} 0.2s ease-out;

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    bottom: ${({ theme }) => theme.layout.space.md};
    /* 넓은 화면: 좌측 메뉴(220px + 간격 32px)만큼 밀어서 가운데 본문 열에 맞춘다 */
    padding-left: calc(220px + ${({ theme }) => theme.layout.space.xl});
  }
`

const BannerInner = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  width: 100%;
  max-width: 568px;
  padding: ${({ theme }) => theme.layout.space.sm};
  padding-left: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.text};
  color: ${({ theme }) => theme.colors.background};
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);

  span {
    flex: 1;
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
    font-weight: 600;
  }

  button {
    min-height: 40px;
    padding: 0 ${({ theme }) => theme.layout.space.md};
  }
`

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.4);

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    align-items: center;
  }
`

const Sheet = styled.div`
  width: 100%;
  max-width: 480px;
  padding: ${({ theme }) => theme.layout.space.lg};
  padding-bottom: calc(${({ theme }) => theme.layout.space.lg} + env(safe-area-inset-bottom));
  border-radius: ${({ theme }) => `${theme.layout.radius.lg} ${theme.layout.radius.lg} 0 0`};
  background: ${({ theme }) => theme.colors.background};
  animation: ${slideUp} 0.2s ease-out;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.md};

  h2 {
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.lg};
  }

  @media (min-width: ${({ theme }) => theme.layout.wide}) {
    border-radius: ${({ theme }) => theme.layout.radius.lg};
  }
`

const Total = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  font-weight: 700;
`

// ---------- 화면 ----------
function ThemeDetail() {
  const { id } = useParams()
  const [result, setResult] = useState({ key: null, theme: null, creator: null })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toast, setToast] = useState('')

  const appliedId = useThemeStore((s) => s.appliedId)
  const previewId = useThemeStore((s) => s.previewId)
  const owned = useThemeStore((s) => s.ownedIds.includes(id))
  const { startPreview, endPreview } = useThemeStore.getState()

  useEffect(() => {
    let ignore = false
    getTheme(id).then(async (theme) => {
      const creator = theme && !theme.official ? await getUser(theme.creatorId) : null
      if (!ignore) setResult({ key: id, theme, creator })
    })
    return () => {
      ignore = true
    }
  }, [id])

  // 이 화면을 떠나면 미리보기는 자동으로 끝난다
  useEffect(() => () => useThemeStore.getState().endPreview(), [id])

  const clearToast = useCallback(() => setToast(''), [])

  if (result.key !== id) {
    return (
      <>
        <BackBar title="테마" fallback="/themes" />
        <Stage>
          <PreviewBox style={{ aspectRatio: '3 / 4' }} />
        </Stage>
      </>
    )
  }

  const { theme, creator } = result
  if (!theme) {
    return (
      <>
        <BackBar title="테마" fallback="/themes" />
        <Section>
          <Notice>테마를 찾을 수 없어요.</Notice>
          <Button as={Link} to="/themes" $variant="secondary">
            마켓으로
          </Button>
        </Section>
      </>
    )
  }

  const listed = theme.status === 'approved'
  const applied = appliedId === theme.id
  const previewing = previewId === theme.id

  const handleAcquire = () => {
    if (theme.price > 0) {
      setConfirmOpen(true)
      return
    }
    run(() => acquireTheme(theme), '보관함에 담았어요')
  }

  const handleBuy = () => {
    setConfirmOpen(false)
    run(() => acquireTheme(theme, 'card'), '구매 완료! 보관함에 담았어요')
  }

  const handleApply = () => run(() => applyTheme(theme), `'${theme.name}' 테마를 적용했어요`)

  // 받기 · 구매 · 적용: 실패하면 안내만 띄운다 (서버가 꺼졌거나 권한이 없음)
  async function run(job, okText) {
    try {
      await job()
      setToast(okText)
    } catch (error) {
      setToast(error.message)
    }
  }

  // 주 버튼: 받기/구매 → 적용하기 → 적용 중
  let primary
  if (!listed) {
    primary = <Button disabled>{theme.status === 'pending' ? '심사 대기 중' : '공개되지 않음'}</Button>
  } else if (!owned) {
    primary = (
      <Button onClick={handleAcquire}>
        {theme.price > 0 ? `구매 · ${won.format(theme.price)}원` : '무료로 받기'}
      </Button>
    )
  } else if (!applied) {
    primary = <Button onClick={handleApply}>적용하기</Button>
  } else {
    primary = (
      <Button disabled>
        <Icon name="check" size={18} /> 적용 중
      </Button>
    )
  }

  return (
    <Page $previewing={previewing}>
      <BackBar title="테마" fallback="/themes" />

      <Stage>
        <PreviewBox>
          <ThemePreview design={theme.design} size="large" />
        </PreviewBox>
      </Stage>

      <Section>
        <div>
          <Name>{theme.name}</Name>
          <Meta>
            <span>{theme.official ? <OfficialBadge>공식</OfficialBadge> : `@${creator?.name ?? theme.creatorId}`}</span>
            <Price value={theme.price} />
          </Meta>
        </div>

        <Description>{theme.description}</Description>

        {!listed && (
          <Notice>
            {theme.status === 'pending'
              ? '심사가 끝나면 마켓에 공개돼요.'
              : `반려된 테마예요. ${theme.rejectReason ?? ''}`}
          </Notice>
        )}

        <Actions>
          <Button
            $variant="secondary"
            onClick={() => (previewing ? endPreview() : startPreview(theme))}
            disabled={applied}
          >
            {previewing ? '미리보기 끝내기' : '미리보기'}
          </Button>
          {primary}
        </Actions>

        {owned && (
          <Meta>
            <span>보관함에 있는 테마예요.</span>
            <Link to="/themes/mine">보관함 가기 →</Link>
          </Meta>
        )}

        <Safety>
          <Icon name="shield" size={28} />
          <div>
            <strong>안전 테마</strong>
            <p>스크립트 없이 색·폰트·배경·아이콘·캐릭터 값만 담았어요. 레이아웃과 버튼 위치는 바뀌지 않고, 심사를 거쳐 공개돼요.</p>
          </div>
        </Safety>

        <SubTitle>바뀌는 요소</SubTitle>
        <ThemeChanges design={theme.design} />
      </Section>

      {previewing && (
        <PreviewBanner>
          <BannerInner>
            <span>앱 전체에 잠깐 입혀 봤어요</span>
            <Button $variant="ghost" onClick={endPreview}>
              끝내기
            </Button>
            {owned ? (
              <Button onClick={handleApply}>적용</Button>
            ) : (
              listed && <Button onClick={handleAcquire}>{theme.price > 0 ? '구매' : '받기'}</Button>
            )}
          </BannerInner>
        </PreviewBanner>
      )}

      {confirmOpen && (
        <Overlay onClick={() => setConfirmOpen(false)}>
          <Sheet role="dialog" aria-modal="true" aria-label="테마 구매" onClick={(e) => e.stopPropagation()}>
            <h2>'{theme.name}' 테마를 구매할까요?</h2>
            <Total>
              결제 금액
              <span>
                {won.format(theme.price)}원 <ExampleTag />
              </span>
            </Total>
            <Notice>발표용 프로토타입이라 실제 결제는 이루어지지 않아요.</Notice>
            <Actions>
              <Button $variant="secondary" onClick={() => setConfirmOpen(false)}>
                취소
              </Button>
              <Button onClick={handleBuy}>구매하기</Button>
            </Actions>
          </Sheet>
        </Overlay>
      )}

      <Toast message={toast} onDone={clearToast} />
    </Page>
  )
}

export default ThemeDetail
