import { Link } from 'react-router-dom'
import styled from 'styled-components'
import Icon from './Icon.jsx'

// 설정 화면들이 함께 쓰는 부품: 메뉴 줄, 켜기/끄기 스위치 (스타일 조각은 settingsStyles.js)

const MenuLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  min-height: 52px;
  padding: ${({ theme }) => theme.layout.space.xs} 0;

  span {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  small {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

export function MenuRow({ to, icon, title, desc }) {
  return (
    <MenuLink to={to}>
      {icon && <Icon name={icon} size={22} />}
      <span>
        <strong>{title}</strong>
        {desc && <small>{desc}</small>}
      </span>
      <Icon name="chevron" size={18} />
    </MenuLink>
  )
}

const SwitchRow = styled.label`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  min-height: 52px;
  cursor: pointer;

  span {
    display: flex;
    flex: 1;
    flex-direction: column;
  }

  small {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  i {
    position: relative;
    flex-shrink: 0;
    width: 48px;
    height: 28px;
    border-radius: 999px;
    background: ${({ theme }) => theme.colors.border};
    transition: background 0.2s;
  }

  i::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
    transition: transform 0.2s;
  }

  input:checked + i {
    background: ${({ theme }) => theme.colors.point};
  }

  input:checked + i::after {
    transform: translateX(20px);
  }

  input:focus-visible + i {
    outline: 2px solid ${({ theme }) => theme.colors.point};
    outline-offset: 2px;
  }
`

// 켜기/끄기 스위치 (실제로는 체크박스라 키보드·화면 낭독기에서도 동작한다)
export function Switch({ checked, onChange, title, desc }) {
  return (
    <SwitchRow>
      <span>
        <strong>{title}</strong>
        {desc && <small>{desc}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true" />
    </SwitchRow>
  )
}

