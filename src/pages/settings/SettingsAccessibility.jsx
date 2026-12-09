import styled from 'styled-components'
import BackBar from '../../components/BackBar.jsx'
import { Switch } from '../../components/SettingsUI.jsx'
import { Group } from '../../components/settingsStyles.js'
import { FONT_SCALES, useSettingsStore } from '../../store/useSettingsStore.js'

// S25 접근성: 글자 크기(앱 전체), 움직임 줄이기. 테마와 따로 저장되어 테마를 바꿔도 유지된다.
const Sizes = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: ${({ theme }) => theme.layout.space.xs};
`

const Size = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 64px;
  padding: ${({ theme }) => theme.layout.space.xs};
  border: 2px solid ${({ $on, theme }) => ($on ? theme.colors.point : theme.colors.border)};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ $on, theme }) => ($on ? theme.colors.surface : theme.colors.background)};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-weight: ${({ $on }) => ($on ? 700 : 400)};
  font-size: ${({ theme }) => theme.layout.fontSize.sm};

  b {
    font-size: ${({ $scale }) => `${$scale * 1.25}rem`};
    line-height: 1.1;
  }
`

const Sample = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: ${({ theme }) => theme.colors.surface};
  line-height: 1.6;
`

function SettingsAccessibility() {
  const fontSize = useSettingsStore((s) => s.fontSize)
  const reduceMotion = useSettingsStore((s) => s.reduceMotion)
  const setFontSize = useSettingsStore((s) => s.setFontSize)
  const setReduceMotion = useSettingsStore((s) => s.setReduceMotion)

  return (
    <>
      <BackBar title="접근성" fallback="/settings" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>접근성 설정</h1>
      <Group aria-labelledby="font-size-title">
        <h2 id="font-size-title">글자 크기</h2>
        <Sizes role="radiogroup" aria-labelledby="font-size-title">
          {FONT_SCALES.map((f) => (
            <Size
              key={f.id}
              type="button"
              role="radio"
              aria-checked={fontSize === f.id}
              $on={fontSize === f.id}
              $scale={f.scale}
              onClick={() => setFontSize(f.id)}
            >
              <b aria-hidden="true">가</b>
              {f.label}
            </Size>
          ))}
        </Sizes>
        <Sample>미리 보기: 오늘 노을 색 그대로 테마 만들고 싶다. 글자 크기는 앱 전체에 바로 적용돼요.</Sample>
      </Group>
      <Group>
        <h2>화면 움직임</h2>
        <Switch
          title="움직임 줄이기"
          desc="화면 전환·떠오르는 효과 같은 애니메이션을 꺼요"
          checked={reduceMotion}
          onChange={setReduceMotion}
        />
      </Group>
    </>
  )
}

export default SettingsAccessibility
