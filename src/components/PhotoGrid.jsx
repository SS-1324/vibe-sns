import styled, { css } from 'styled-components'
import Icon from './Icon.jsx'

// 사진 배치 규칙
// - 1장: 크게 한 장 / 2장: 나란히 / 3장: 왼쪽 큰 한 장 + 오른쪽 두 장 / 4장: 2×2
// - 카드(max=4)에서 5장 이상이면 4번째 칸에 "+N"
// - 상세(max=16)에서 5장 이상이면 4열 격자로 전부 (최대 16장)

const Grid = styled.div`
  display: grid;
  gap: 3px;
  border-radius: ${({ theme }) => theme.layout.radius.md};
  overflow: hidden;

  ${({ $layout }) =>
    ({
      one: css`
        grid-template-columns: 1fr;
        & > * {
          aspect-ratio: 4 / 3;
        }
      `,
      two: css`
        grid-template-columns: 1fr 1fr;
        & > * {
          aspect-ratio: 1;
        }
      `,
      three: css`
        grid-template-columns: 1fr 1fr;
        grid-template-rows: 1fr 1fr;
        aspect-ratio: 4 / 3;
        & > :first-child {
          grid-row: span 2;
        }
      `,
      four: css`
        grid-template-columns: 1fr 1fr;
        & > * {
          aspect-ratio: 4 / 3;
        }
      `,
      many: css`
        grid-template-columns: repeat(4, 1fr);
        & > * {
          aspect-ratio: 1;
        }
      `,
    })[$layout]}
`

const Cell = styled.div`
  position: relative;
  min-height: 0;
  background: ${({ theme }) => theme.colors.surface};

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`

const More = styled.span`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 1.375rem;
  font-weight: 800;
`

const VideoBox = styled.div`
  position: relative;
  aspect-ratio: 16 / 10;
  border-radius: ${({ theme }) => theme.layout.radius.md};
  overflow: hidden;
  background: #000;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.85;
  }
`

const Play = styled.span`
  position: absolute;
  left: 50%;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  transform: translate(-50%, -50%);
`

const Duration = styled.span`
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
`

const LAYOUTS = { 1: 'one', 2: 'two', 3: 'three', 4: 'four' }

export function VideoThumb({ video }) {
  return (
    <VideoBox>
      <img src={video.thumbnail} alt="영상 썸네일" />
      <Play>
        <Icon name="play" size={26} />
      </Play>
      <Duration>{video.duration}</Duration>
    </VideoBox>
  )
}

function PhotoGrid({ photos, max = 4 }) {
  if (!photos.length) return null
  const overflow = photos.length > max
  const shown = overflow ? photos.slice(0, max) : photos
  const layout = shown.length > 4 ? 'many' : LAYOUTS[shown.length]

  return (
    <Grid $layout={layout}>
      {shown.map((src, i) => (
        <Cell key={`${src}-${i}`}>
          <img src={src} alt={`사진 ${i + 1}`} loading="lazy" />
          {overflow && i === shown.length - 1 && <More>+{photos.length - max}</More>}
        </Cell>
      ))}
    </Grid>
  )
}

export default PhotoGrid
