import plans from '../mocks/plans.json'
import { respond } from './client.js'

// 가격·용량은 발표용 예시값 (isExample: true) — 화면에 "예시" 표시를 붙인다.
export const getPlans = () => respond(plans)
