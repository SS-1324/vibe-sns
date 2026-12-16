import plans from '../mocks/plans.json'
import { respond } from './client.js'
import { request } from './http.js'
import { isServerMode } from './mode.js'

// 요금제 표. 가격·용량은 발표용 예시값 (isExample: true) — 화면에 "예시" 표시를 붙인다.
// 서버 로그인이면 서버의 표 (사이트 수 한도를 서버도 같은 값으로 검사한다).
export const getPlans = () => (isServerMode() ? request('/plans') : respond(plans))
