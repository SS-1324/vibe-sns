import styled from 'styled-components'
import { sanitizeDesign } from '../themes/sanitizeDesign.js'
import Icon from './Icon.jsx'

// 테마 상세의 "바뀌는 요소" 목록: 색 · 폰트 · 배경 · 아이콘 · 캐릭터 · 글쓰기 버튼 · 기본 프로필 · 메뉴 아이콘
const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  border-radius: ${({ theme }) => theme.layout.radius.lg};
  border: 1px solid ${({ theme }) => theme.colors.border};
  overflow: hidden;
`

const Row = styled.li`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.layout.space.md};
  min-height: 56px;
  padding: ${({ theme }) => `${theme.layout.space.sm} ${theme.layout.space.md}`};

  & + & {
    border-top: 1px solid ${({ theme }) => theme.colors.border};
  }
`

const Label = styled.span`
  font-weight: 700;
`

const Value = styled.span`
  display: flex;
  align-items: center;
  gap: 6px;
  color: ${({ theme }) => theme.colors.subText};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};
  text-align: right;
`

const Swatch = styled.span`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
`

const FontSample = styled.span`
  font-family: ${({ $family }) => $family};
  font-size: ${({ theme }) => theme.layout.fontSize.lg};
  color: ${({ theme }) => theme.colors.text};
`

const BgSample = styled.span`
  width: 56px;
  height: 32px;
  border-radius: ${({ theme }) => theme.layout.radius.sm};
  background-color: ${({ $color }) => $color};
  background-image: ${({ $image }) => ($image ? `url(${$image})` : 'none')};
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.1);
`

const CharacterImg = styled.img`
  width: 40px;
  height: 40px;
`

const ThemeImg = styled.img`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: ${({ $round }) => ($round ? '50%' : '0')};
`

const NAV_KEYS = ['home', 'search', 'theme', 'create', 'dm', 'site', 'profile']

const ICON_LABEL = { line: '얇은 선', filled: '채움', rounded: '둥근 굵은 선' }

function ThemeChanges({ design }) {
  const d = sanitizeDesign(design)
  const c = d.colors

  return (
    <List>
      <Row>
        <Label>색</Label>
        <Value>
          {[c.background, c.surface, c.point, c.text].map((color, i) => (
            <Swatch key={i} $color={color} title={color} />
          ))}
        </Value>
      </Row>
      <Row>
        <Label>폰트</Label>
        <Value>
          <FontSample $family={d.font.family}>가나다 Aa</FontSample>
        </Value>
      </Row>
      <Row>
        <Label>배경</Label>
        <Value>
          {d.background.image ? '무늬' : '단색'}
          <BgSample $color={c.background} $image={d.background.image} />
        </Value>
      </Row>
      <Row>
        <Label>아이콘</Label>
        <Value>
          {ICON_LABEL[d.iconStyle]}
          <Icon name="home" size={22} iconStyle={d.iconStyle} />
          <Icon name="theme" size={22} iconStyle={d.iconStyle} />
          <Icon name="bell" size={22} iconStyle={d.iconStyle} />
        </Value>
      </Row>
      <Row>
        <Label>캐릭터</Label>
        <Value>
          {d.character ? <CharacterImg src={d.character} alt="테마 캐릭터" /> : '없음'}
        </Value>
      </Row>
      <Row>
        <Label>글쓰기 버튼</Label>
        <Value>
          {d.composeButton ? <ThemeImg src={d.composeButton} alt="테마 글쓰기 버튼" $size={40} /> : '기본 모양'}
        </Value>
      </Row>
      <Row>
        <Label>기본 프로필</Label>
        <Value>
          {d.defaultAvatar ? (
            <ThemeImg src={d.defaultAvatar} alt="테마 기본 프로필 이미지" $size={36} $round />
          ) : (
            '기본 모양'
          )}
        </Value>
      </Row>
      <Row>
        <Label>메뉴 아이콘</Label>
        <Value>
          {d.navIcons
            ? NAV_KEYS.filter((k) => d.navIcons[k]).map((k) => (
                <ThemeImg key={k} src={d.navIcons[k]} alt="" $size={24} />
              ))
            : '기본 모양'}
        </Value>
      </Row>
    </List>
  )
}

export default ThemeChanges
