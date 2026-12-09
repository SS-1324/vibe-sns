import styled, { ThemeProvider } from 'styled-components'
import { buildTheme } from '../themes/defaultTheme.js'
import { sanitizeDesign } from '../themes/sanitizeDesign.js'
import Icon from './Icon.jsx'
import NavIcon from './NavIcon.jsx'

// 테마를 입힌 "작은 앱 화면". 이미지 파일 대신 테마 값으로 직접 그려서,
// 카드 대표 이미지(compact)와 상세 미리보기(large) 모두에 쓴다.
// 모든 크기를 em으로 잡고, 바깥 font-size 하나로 전체 크기를 조절한다.
// size별 대략 폭: mini ≈ 60px(목록 썸네일), small ≈ 100px, compact ≈ 150px(마켓 카드), large ≈ 260px(상세)
const SIZES = {
  mini: { font: '4.5px', icon: 7 },
  small: { font: '6.5px', icon: 10 },
  compact: { font: '9px', icon: 13 },
  large: { font: '16px', icon: 22 },
}

const Frame = styled.div`
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  font-size: ${({ $size }) => SIZES[$size].font};
  border-radius: 1.4em;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.background};
  background-image: ${({ theme }) =>
    theme.background.image ? `url(${theme.background.image})` : 'none'};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.font.family};
  display: flex;
  flex-direction: column;
`

const Bar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.9em 1.1em;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  font-weight: 800;
  font-size: 1.1em;
  color: ${({ theme }) => theme.colors.point};

  svg {
    color: ${({ theme }) => theme.colors.text};
  }
`

const Feed = styled.div`
  flex: 1;
  min-height: 0; /* 내용이 넘쳐도 하단 탭은 항상 보이게, 피드 영역만 잘린다 */
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 0.8em;
  padding: 0.9em;
`

const Card = styled.div`
  padding: 0.8em;
  border-radius: 1em;
  background: ${({ theme }) => theme.colors.surface};
`

const Author = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5em;
  font-size: 0.95em;
  font-weight: 700;
`

// 작성자 프로필 이미지: 테마 기본 프로필 이미지가 있으면 그것, 없으면 포인트색 동그라미
const Face = styled.span`
  flex-shrink: 0;
  width: 1.6em;
  height: 1.6em;
  border-radius: 50%;
  background: ${({ theme }) =>
    theme.defaultAvatar ? `center / cover url(${theme.defaultAvatar})` : theme.colors.point};
`

// 글쓰기(+) 버튼: 테마 이미지가 있으면 이미지, 없으면 포인트색 동그라미 + 아이콘
const Fab = styled.span`
  position: absolute;
  right: 0.8em;
  bottom: 4.2em;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3.4em;
  height: 3.4em;
  border-radius: 50%;
  background: ${({ theme }) => (theme.composeButton ? 'transparent' : theme.colors.point)};
  color: ${({ theme }) => theme.colors.onPoint};
  filter: drop-shadow(0 0.3em 0.4em rgba(0, 0, 0, 0.2));

  img {
    width: 100%;
    height: 100%;
  }
`

const Text = styled.p`
  margin: 0.5em 0 0;
  font-size: 0.95em;
  line-height: 1.4;
`

const Sub = styled.span`
  color: ${({ theme }) => theme.colors.subText};
  font-size: 0.85em;
  font-weight: 400;
`

const Photo = styled.div`
  margin-top: 0.6em;
  height: 4.5em;
  border-radius: 0.7em;
  background: linear-gradient(
    135deg,
    ${({ theme }) => theme.colors.point}55,
    ${({ theme }) => theme.colors.point}15
  );
`

const Button = styled.div`
  align-self: flex-start;
  padding: 0.45em 1em;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.point};
  color: ${({ theme }) => theme.colors.onPoint};
  font-size: 0.9em;
  font-weight: 700;
`

const Tabs = styled.div`
  display: flex;
  justify-content: space-around;
  padding: 0.7em 0 0.9em;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.subText};

  & > :first-child {
    color: ${({ theme }) => theme.colors.point};
  }
`

const Character = styled.img`
  position: absolute;
  left: 0.6em;
  bottom: 3.6em;
  width: 5.2em;
  height: 5.2em;
  filter: drop-shadow(0 0.3em 0.4em rgba(0, 0, 0, 0.15));
`

const TAB_ICONS = ['home', 'search', 'create', 'dm', 'profile'] // 하단 탭과 같은 순서

function ThemePreview({ design, size = 'compact' }) {
  const theme = buildTheme(sanitizeDesign(design))
  const iconSize = SIZES[size].icon

  return (
    <ThemeProvider theme={theme}>
      <Frame $size={size} aria-hidden="true">
        <Bar>
          vibe-sns
          <Icon name="bell" size={iconSize} />
        </Bar>
        <Feed>
          <Card>
            <Author>
              <Face />
              하늘 <Sub>· 방금</Sub>
            </Author>
            <Text>오늘 그린 그림 올려요!</Text>
            <Photo />
          </Card>
          <Card>
            <Author>
              <Face />
              도윤
            </Author>
            <Text>테마 바꾸니까 기분도 새로워요.</Text>
          </Card>
          <Button>게시</Button>
        </Feed>
        {theme.character && <Character src={theme.character} alt="" />}
        <Fab>
          {theme.composeButton ? (
            <img src={theme.composeButton} alt="" />
          ) : (
            <Icon name="create" size={iconSize} />
          )}
        </Fab>
        <Tabs>
          {TAB_ICONS.map((name, i) => (
            <NavIcon key={name} name={name} size={iconSize} active={i === 0} />
          ))}
        </Tabs>
      </Frame>
    </ThemeProvider>
  )
}

export default ThemePreview
