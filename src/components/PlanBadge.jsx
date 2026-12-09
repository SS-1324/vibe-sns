import styled from 'styled-components'
import { usePlanStore } from '../store/usePlanStore.js'
import Icon from './Icon.jsx'

// 프리미엄 사용자에게만 보이는 배지 (무료면 아무것도 그리지 않는다)
const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 10px;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: linear-gradient(135deg, #f6c453, #f08a5d);
  color: #2a1a05;
  font-size: 0.75rem;
  font-weight: 800;
  white-space: nowrap;
`

// plan을 주면 그 값으로(다른 사람 프로필), 없으면 내 요금제로 표시한다
function PlanBadge({ plan: planOf }) {
  const myPlan = usePlanStore((s) => s.plan)
  const plan = planOf ?? myPlan
  if (plan !== 'premium') return null
  return (
    <Badge aria-label="프리미엄 회원">
      <Icon name="check" size={12} /> 프리미엄
    </Badge>
  )
}

export default PlanBadge
