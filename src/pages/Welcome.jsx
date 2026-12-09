import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { getTheme } from '../api/themes.js'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import ThemePreview from '../components/ThemePreview.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { defaultTheme } from '../themes/defaultTheme.js'

// S1 온보딩: 소개 3장 (SNS · 내 웹 · 테마) → 시작하기 → 로그인
// 문구는 작업용 컨셉 문구 "짧게 말하고, 크게 보여 준다." 기준 (기획서: 미정)

const Screen = styled.div`
  min-height: 100vh;
  max-width: 430px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  padding: ${({ theme }) => theme.layout.space.md};
  padding-bottom: calc(${({ theme }) => theme.layout.space.lg} + env(safe-area-inset-bottom));
`

const Top = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 48px;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.point};
`

const Skip = styled.button`
  border: 0;
  background: none;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  padding: ${({ theme }) => theme.layout.space.sm};
`

const Viewport = styled.div`
  flex: 1;
  overflow: hidden;
  touch-action: pan-y;
`

const Track = styled.div`
  display: flex;
  height: 100%;
  transform: translateX(${({ $index }) => `-${$index * 100}%`});
  transition: transform 0.35s ease;
`

const Slide = styled.section`
  flex: 0 0 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: ${({ theme }) => theme.layout.space.lg};
  padding: ${({ theme }) => theme.layout.space.md} 0;
`

const Visual = styled.div`
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
  overflow: hidden;
`

const Copy = styled.div`
  text-align: center;

  h1 {
    margin: 0 0 ${({ theme }) => theme.layout.space.sm};
    font-size: 1.625rem;
    line-height: 1.3;
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.subText};
    line-height: 1.6;
  }
`

const Dots = styled.div`
  display: flex;
  justify-content: center;
  gap: 6px;
  margin: ${({ theme }) => theme.layout.space.md} 0;
`

const Dot = styled.button`
  width: ${({ $active }) => ($active ? '22px' : '8px')};
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: ${({ $active, theme }) => ($active ? theme.colors.point : theme.colors.border)};
  transition: width 0.25s, background 0.25s;
`

// --- 1장: 짧은 글 피드 ---
const MiniPost = styled.div`
  width: 240px;
  padding: 14px;
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.background};
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
  font-size: 0.8125rem;
  transform: ${({ $tilt }) => `rotate(${$tilt}deg)`};

  & + & {
    margin-top: -4px;
  }

  b {
    display: block;
    margin-bottom: 4px;
  }

  div {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 3px;
    margin-top: 8px;
  }

  img {
    border-radius: 4px;
    aspect-ratio: 1;
  }

  span {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 8px;
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

// --- 2장: 내 웹 ---
const Browser = styled.div`
  width: 260px;
  border-radius: 14px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.background};
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
`

const Address = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.subText};

  i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${({ theme }) => theme.colors.border};
  }

  b {
    margin-left: 4px;
    color: ${({ theme }) => theme.colors.text};
  }
`

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 10px;

  h3 {
    grid-column: 1 / -1;
    margin: 0 0 4px;
    font-size: 0.875rem;
  }

  img {
    border-radius: 6px;
    aspect-ratio: 1;
  }
`

// --- 3장: 테마 ---
const Fan = styled.div`
  position: relative;
  width: 280px;
  height: 230px;

  & > div {
    position: absolute;
    top: 10px;
    width: 120px;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
    border-radius: 12px;
  }

  & > div:nth-child(1) {
    left: 0;
    transform: rotate(-10deg);
  }
  & > div:nth-child(2) {
    left: 80px;
    top: 0;
    z-index: 1;
  }
  & > div:nth-child(3) {
    right: 0;
    transform: rotate(10deg);
  }
`

const SLIDES = [
  {
    title: '짧게 말하고',
    body: '200자 글과 사진 16장 또는 영상 1개로\n오늘의 나를 기록해요.',
  },
  {
    title: '크게 보여 줘요',
    body: '템플릿을 고르면 내 웹사이트가 바로 생겨요.\n서버도 도메인도 몰라도 괜찮아요.',
  },
  {
    title: '내 SNS를 내 취향의 UI로',
    body: '테마 마켓에서 고르고, 한 번에 바꿔요.\n직접 만든 테마를 팔 수도 있어요.',
  },
]

const PHOTOS = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p11'].map((p) => `/mock/photos/${p}.svg`)

function Welcome() {
  const navigate = useNavigate()
  const finishOnboarding = useAuthStore((s) => s.finishOnboarding)
  const [index, setIndex] = useState(0)
  const [fanThemes, setFanThemes] = useState([])
  const startX = useRef(null)
  const last = index === SLIDES.length - 1

  useEffect(() => {
    Promise.all([getTheme('bunny-milk'), getTheme('midnight')]).then(setFanThemes)
  }, [])

  const start = () => {
    finishOnboarding()
    navigate('/login')
  }

  const go = (next) => setIndex(Math.max(0, Math.min(SLIDES.length - 1, next)))

  // 손가락으로 밀어서 넘기기
  const onPointerDown = (e) => {
    startX.current = e.clientX
  }
  const onPointerUp = (e) => {
    if (startX.current === null) return
    const dx = e.clientX - startX.current
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1))
    startX.current = null
  }

  const visuals = [
    <div key="sns">
      <MiniPost $tilt={-3}>
        <b>하늘</b>
        오늘 그린 그림 올려요!
        <div>
          {PHOTOS.slice(0, 4).map((src) => (
            <img key={src} src={src} alt="" />
          ))}
        </div>
        <span>
          <Icon name="heart" size={14} /> 128
        </span>
      </MiniPost>
      <MiniPost $tilt={2}>
        <b>지호</b>
        AI랑 만든 점프 게임 공개!
      </MiniPost>
    </div>,
    <Browser key="web">
      <Address>
        <i />
        <i />
        <i />
        <b>haneul.vibe-sns.app</b>
      </Address>
      <Gallery>
        <h3>하늘의 그림방</h3>
        {PHOTOS.slice(2, 8).map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </Gallery>
    </Browser>,
    <Fan key="theme">
      <div>
        <ThemePreview design={fanThemes[1]?.design ?? defaultTheme} size="small" />
      </div>
      <div>
        <ThemePreview design={fanThemes[0]?.design ?? defaultTheme} size="small" />
      </div>
      <div>
        <ThemePreview design={defaultTheme} size="small" />
      </div>
    </Fan>,
  ]

  return (
    <Screen>
      <Top>
        vibe-sns
        <Skip onClick={start}>건너뛰기</Skip>
      </Top>

      <Viewport onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <Track $index={index}>
          {SLIDES.map((s, i) => (
            <Slide key={s.title} aria-hidden={i !== index}>
              <Visual>{visuals[i]}</Visual>
              <Copy>
                <h1>{s.title}</h1>
                <p style={{ whiteSpace: 'pre-line' }}>{s.body}</p>
              </Copy>
            </Slide>
          ))}
        </Track>
      </Viewport>

      <Dots>
        {SLIDES.map((s, i) => (
          <Dot key={s.title} $active={i === index} onClick={() => go(i)} aria-label={`${i + 1}번째 소개`} />
        ))}
      </Dots>

      <Button onClick={last ? start : () => go(index + 1)}>{last ? '시작하기' : '다음'}</Button>
    </Screen>
  )
}

export default Welcome
