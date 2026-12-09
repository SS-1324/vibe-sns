import faq from '../mocks/faq.json'
import policies from '../mocks/terms.json'
import { respond } from './client.js'

// 고객센터 (PRD F9): 자주 묻는 질문. 문의 접수는 아직 서버가 없어 형식만 검사한다.
export const getFaq = () => respond(faq)

export const INQUIRY_TYPES = ['계정', '테마', '웹사이트', '결제', 'DM', '기타']

export function checkInquiry({ type, email, content }) {
  if (!type) return '문의 종류를 골라 주세요.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '답변 받을 이메일 형식을 확인해 주세요.'
  if (content.trim().length < 10) return '문의 내용을 10자 이상 적어 주세요.'
  return null
}

// 약관·개인정보 처리방침 (시연용 예시 문서)
export const getPolicy = (kind) => respond(policies[kind] ?? null)
