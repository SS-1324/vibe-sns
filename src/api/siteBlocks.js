// 개인 웹페이지의 블록 규칙 (PRD F21). 서버 SiteBlocks.java와 같은 값 — 최종 검사는 서버가 한다.
// 모양: heading { text } · text { text } · image { src, caption } · gallery { images } · link { label, url } · posts · divider
// 모든 블록에 id · type이 있다. HTML은 받지 않고, 글자는 글자 그대로 그린다.

export const SITE_LIMITS = { blocks: 30, photos: 20, gallery: 12, photoBytes: 5 * 1024 * 1024 }

export const BLOCK_TYPES = [
  { type: 'heading', name: '제목', empty: { text: '' } },
  { type: 'text', name: '글', empty: { text: '' } },
  { type: 'image', name: '이미지', empty: { src: '', caption: '' } },
  { type: 'gallery', name: '갤러리', empty: { images: [] } },
  { type: 'link', name: '링크 버튼', empty: { label: '', url: '' } },
  { type: 'posts', name: '내 SNS 글', empty: {} },
  { type: 'divider', name: '구분선', empty: {} },
]

export const blockName = (type) => BLOCK_TYPES.find((t) => t.type === type)?.name

export const newBlock = (type) => ({
  id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  ...BLOCK_TYPES.find((t) => t.type === type).empty,
})

// 누를 수 있는 링크: https 주소만. "https://은행.com@나쁜곳"처럼 눈을 속이는 주소도 막는다
export function isSafeLink(url) {
  try {
    const { protocol, hostname, username, password } = new URL(url)
    return protocol === 'https:' && hostname.includes('.') && !username && !password
  } catch {
    return false
  }
}

// 다 적고 나면 주소를 다듬는다: "naver.com" → "https://naver.com/". 고칠 수 없으면 그대로 둔다
export function tidyLink(text) {
  const url = text.trim()
  if (!url) return ''
  const full = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`
  return isSafeLink(full) ? new URL(full).href : url
}

// 페이지에 그릴 수 있는 이미지: 우리 서비스 안의 주소만 (외부 주소 · data: 불가)
const IMAGE = /^\/(mock\/[a-z0-9-]+\/[a-z0-9-]+\.(svg|png|jpg|webp)|api\/v1\/images\/(site|post)\/[0-9a-f-]{36}\.(jpg|png))$/
export const isPageImage = (src) => typeof src === 'string' && IMAGE.test(src)

// 방문자에게 보일 만큼 채워진 블록인지. 비어 있는 블록은 편집 화면에만 자리를 보여 준다
export function isFilled(block, posts = []) {
  switch (block.type) {
    case 'heading':
    case 'text':
      return Boolean(block.text?.trim())
    case 'image':
      return isPageImage(block.src)
    case 'gallery':
      return Boolean(block.images?.some(isPageImage))
    case 'link':
      return Boolean(block.label?.trim()) && isSafeLink(block.url)
    case 'posts':
      return posts.length > 0
    case 'divider':
      return true
    default:
      return false
  }
}
