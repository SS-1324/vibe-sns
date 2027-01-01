import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { sendMessage } from '../api/messages.js'
import { findUsers, getUsers } from '../api/users.js'
import { useFollows } from '../hooks/useFollows.js'
import { useAuthStore } from '../store/useAuthStore.js'
import BottomSheet from './BottomSheet.jsx'
import Icon from './Icon.jsx'
import UserAvatar from './UserAvatar.jsx'

// 공유 버튼 (PRD F7): 받을 사람을 고르면 그 사람과의 DM에 글 카드가 들어간다.
// 목록은 내가 팔로우한 사람이 먼저, 그다음 나머지. 이름·핸들로 찾을 수 있다.
const Btn = styled.button`
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 0 ${({ theme }) => theme.layout.space.sm};
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

const Find = styled.input`
  min-height: 44px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
`

const People = styled.ul`
  display: flex;
  flex-direction: column;
  max-height: 46vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
`

const Person = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  width: 100%;
  min-height: 56px;
  padding: ${({ theme }) => theme.layout.space.xs} ${({ theme }) => theme.layout.space.sm};
  border: 0;
  border-radius: ${({ theme }) => theme.layout.radius.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  text-align: left;

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }

  span {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  small {
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Tag = styled.em`
  flex-shrink: 0;
  color: ${({ theme }) => theme.colors.point};
  font-size: 0.75rem;
  font-style: normal;
  font-weight: 700;
`

const Row = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.layout.space.sm};

  > * {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    min-height: 44px;
    border: 0;
    border-radius: ${({ theme }) => theme.layout.radius.full};
    font: inherit;
    font-weight: 700;
  }

  > button {
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
  }

  > a {
    background: ${({ theme }) => theme.colors.point};
    color: ${({ theme }) => theme.colors.onPoint};
  }
`

const Stop = styled.span`
  display: inline-flex;
  margin-left: auto;
`
const stop = (e) => e.stopPropagation()
const SEARCH_DELAY_MS = 250

function ShareButton({ post }) {
  const me = useAuthStore((s) => s.user)
  const follows = useFollows()
  const [open, setOpen] = useState(false)
  const [users, setUsers] = useState(null)
  const [query, setQuery] = useState('')
  const [sentTo, setSentTo] = useState(null)
  const [error, setError] = useState('')

  const openSheet = () => {
    setOpen(true)
    setQuery('')
    setSentTo(null)
    setError('')
  }
  const close = () => setOpen(false)

  const followingIds = follows.followingOf(me.id)
  const following = new Set(followingIds)
  const q = query.trim().toLowerCase()

  // 받을 사람: 검색어가 없으면 회원 목록(내가 팔로우한 사람은 꼭), 있으면 서버에서 찾는다 (입력이 잠깐 멈췄을 때)
  const followingKey = followingIds.join(',')
  useEffect(() => {
    if (!open) return
    let ignore = false
    const load = async () => {
      const list = q ? await findUsers(q) : await getUsers(followingKey ? followingKey.split(',') : [])
      if (!ignore) setUsers(list)
    }
    const timer = setTimeout(load, q ? SEARCH_DELAY_MS : 0)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [open, q, followingKey])

  const people = (users ?? [])
    .filter((u) => u.id !== me.id)
    .filter((u) => !q || u.name.toLowerCase().includes(q) || (u.handle ?? u.id).toLowerCase().includes(q))
    .sort((a, b) => Number(following.has(b.id)) - Number(following.has(a.id)))

  const shareTo = async (user) => {
    setError('')
    try {
      await sendMessage(user.id, 'post', post.id)
      setSentTo(user)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stop onClick={stop} onKeyDown={stop}>
      <Btn type="button" aria-label="DM으로 공유" onClick={openSheet}>
        <Icon name="share" size={20} />
      </Btn>

      {open && (
        <BottomSheet label="DM으로 공유" onClose={close}>
          {sentTo ? (
            <>
              <h2>{sentTo.name}님에게 보냈어요</h2>
              <p>대화방에 글 카드가 들어갔어요.</p>
              <Row>
                <button type="button" onClick={close}>
                  닫기
                </button>
                <Link to={`/messages/${sentTo.id}`}>대화방 보기</Link>
              </Row>
            </>
          ) : (
            <>
              <h2>누구에게 보낼까요?</h2>
              {error && (
                <p role="alert" style={{ margin: 0, color: '#d64545' }}>
                  보내지 못했어요: {error}
                </p>
              )}
              <Find
                type="search"
                aria-label="받을 사람 찾기"
                placeholder="이름 또는 @아이디"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <People aria-label="받을 사람">
                {users && people.length === 0 && <li style={{ padding: 8 }}>찾는 사람이 없어요.</li>}
                {people.map((u) => (
                  <li key={u.id}>
                    <Person type="button" onClick={() => shareTo(u)} aria-label={`${u.name}님에게 보내기`}>
                      <UserAvatar src={u.avatar} size={40} />
                      <span>
                        <strong>{u.name}</strong>
                        <small>@{u.handle ?? u.id}</small>
                      </span>
                      {following.has(u.id) && <Tag>팔로잉</Tag>}
                    </Person>
                  </li>
                ))}
              </People>
            </>
          )}
        </BottomSheet>
      )}
    </Stop>
  )
}

export default ShareButton
