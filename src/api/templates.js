import templates from '../mocks/templates.json'
import { respond, respondOne } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// 웹사이트 템플릿 4종. 서버 로그인이면 서버, 아니면 mock.
export const getTemplates = () => (isServerMode() ? request('/templates') : respond(templates))

// 없으면 null
export async function getTemplate(id) {
  if (!isServerMode()) return respondOne(templates, id)
  try {
    return await request(`/templates/${encodeURIComponent(id)}`)
  } catch {
    return null
  }
}
