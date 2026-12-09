import styled, { useTheme } from 'styled-components'
import Icon from './Icon.jsx'

// 메뉴 아이콘. 테마에 그 자리 이미지(navIcons)가 있으면 이미지를, 없으면 기본 선 아이콘을 그린다.
// 크기는 테마와 상관없이 고정 (PRD: 버튼 크기는 바꾸지 않는다). 현재 메뉴가 아니면 흐리게.
const Img = styled.img`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  object-fit: contain;
  opacity: ${({ $active }) => ($active ? 1 : 0.5)};
  transition: opacity 0.15s;
`

function NavIcon({ name, active = false, size = 24 }) {
  const theme = useTheme()
  const image = theme.navIcons?.[name]
  if (image) return <Img src={image} alt="" $size={size} $active={active} />
  return <Icon name={name} size={size} active={active} />
}

export default NavIcon
