import { defaultTheme } from './defaultTheme.js'

// 마켓 테마는 남이 만든 데이터다. 화면(CSS)에 넣기 전에 정해진 모양의 값만 통과시킨다.
// 규칙에 맞지 않는 값은 버리고 기본 테마 값을 쓴다. → 테마로 스크립트·CSS 주입·외부 이미지 불가.

const COLOR = /^#[0-9A-Fa-f]{6}$/
// 폰트 이름: 글자·숫자·공백·쉼표·작은따옴표·하이픈만 (세미콜론, 괄호, url() 같은 것은 불가)
const FONT_FAMILY = /^[A-Za-z0-9가-힣\s,'-]{1,200}$/
// 이미지는 우리 서비스 안의 경로만 (외부 주소, data:, javascript: 불가)
const LOCAL_IMAGE = /^\/mock\/[a-z0-9-]+\/[a-z0-9-]+\.(svg|png|jpg|webp)$/
const ICON_STYLES = ['line', 'filled', 'rounded']
// 테마가 이미지로 바꿀 수 있는 메뉴 아이콘 자리 (이 일곱 개 말고는 받지 않는다)
export const NAV_ICON_KEYS = ['home', 'search', 'theme', 'create', 'dm', 'site', 'profile']

const pick = (value, isValid, fallback) => (isValid(value) ? value : fallback)
const isLocalImage = (v) => typeof v === 'string' && LOCAL_IMAGE.test(v)

// 메뉴 아이콘: 정해진 다섯 자리 중 올바른 이미지 경로만 남긴다. 하나도 없으면 null(기본 아이콘)
function pickNavIcons(value) {
  if (!value || typeof value !== 'object') return null
  const icons = {}
  for (const key of NAV_ICON_KEYS) {
    if (isLocalImage(value[key])) icons[key] = value[key]
  }
  return Object.keys(icons).length ? icons : null
}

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
    character: pick(d.character, isLocalImage, null),
    // 글쓰기(+) 버튼 이미지, 기본 프로필 이미지, 메뉴 아이콘 이미지 — 없으면 테마 색으로 칠한 기본 모양
    composeButton: pick(d.composeButton, isLocalImage, null),
    defaultAvatar: pick(d.defaultAvatar, isLocalImage, null),
    navIcons: pickNavIcons(d.navIcons),
  }
}
