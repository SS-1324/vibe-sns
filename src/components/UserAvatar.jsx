import styled, { useTheme } from 'styled-components'

// 프로필 이미지. 사용자가 직접 설정한 이미지(src)가 있으면 그것을,
// 없으면 "보는 사람이 적용한 테마"의 기본 프로필 이미지를 보여 준다 (카카오톡 방식).
// 테마에도 기본 이미지가 없으면 테마 색으로 칠한 사람 실루엣을 그린다.
const Img = styled.img`
  flex-shrink: 0;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  object-fit: cover;
`

const Svg = styled.svg`
  flex-shrink: 0;
  border-radius: 50%;
`

function UserAvatar({ src, size = 44 }) {
  const theme = useTheme()
  const image = src || theme.defaultAvatar

  if (image) return <Img src={image} alt="" $size={size} />

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" fill={theme.colors.surface} />
      <circle cx="20" cy="16" r="7" fill={theme.colors.point} fillOpacity="0.55" />
      <path d="M6 40c1.5-8 7-12 14-12s12.5 4 14 12z" fill={theme.colors.point} fillOpacity="0.55" />
    </Svg>
  )
}

export default UserAvatar
