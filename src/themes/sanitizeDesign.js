import { defaultTheme } from './defaultTheme.js'

// 마켓 테마는 남이 만든 데이터다. 화면(CSS)에 넣기 전에 정해진 모양의 값만 통과시킨다.
// 규칙에 맞지 않는 값은 버리고 기본 테마 값을 쓴다. → 테마로 스크립트·CSS 주입·외부 이미지 불가.

const COLOR = /^#[0-9A-Fa-f]{6}$/
// 폰트 이름: 글자·숫자·공백·쉼표·작은따옴표·하이픈만 (세미콜론, 괄호, url() 같은 것은 불가)
const FONT_FAMILY = /^[A-Za-z0-9가-힣\s,'-]{1,200}$/
// 이미지는 우리 서비스 안의 경로만 (외부 주소, data:, javascript: 불가)
const LOCAL_IMAGE = /^\/mock\/[a-z0-9-]+\/[a-z0-9-]+\.(svg|png|jpg|webp)$/
const ICON_STYLES = ['line', 'filled', 'rounded']

const pick = (value, isValid, fallback) => (isValid(value) ? value : fallback)

export function sanitizeDesign(design) {
  const base = defaultTheme
  const d = design ?? {}

  const colors = {}
  for (const key of Object.keys(base.colors)) {
    colors[key] = pick(d.colors?.[key], (v) => COLOR.test(v ?? ''), base.colors[key])
  }

  return {
    colors,
    font: {
      family: pick(d.font?.family, (v) => FONT_FAMILY.test(v ?? ''), base.font.family),
    },
    background: {
      image: pick(d.background?.image, (v) => LOCAL_IMAGE.test(v ?? ''), null),
    },
    iconStyle: pick(d.iconStyle, (v) => ICON_STYLES.includes(v), base.iconStyle),
    character: pick(d.character, (v) => LOCAL_IMAGE.test(v ?? ''), null),
  }
}
