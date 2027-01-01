import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { getUsers, toProfilePath } from '../api/users.js'
import BackBar from '../components/BackBar.jsx'
import FollowButton from '../components/FollowButton.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useFollows } from '../hooks/useFollows.js'
import { useAuthStore } from '../store/useAuthStore.js'

// S19 팔로우 목록: 팔로잉 / 팔로워 탭. 목록에서도 바로 팔로우할 수 있다.
const TABS = [
  { id: 'following', label: '팔로잉' },
  { id: 'followers', label: '팔로워' },
]

const Tabs = styled.div`
  display: flex;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const Tab = styled.button`
  flex: 1;
  min-height: 44px;
  border: 0;
  border-bottom: 3px solid ${({ $on, theme }) => ($on ? theme.colors.point : 'transparent')};
  background: transparent;
  color: ${({ $on, theme }) => ($on ? theme.colors.text : theme.colors.subText)};
  font: inherit;
  font-weight: 700;
`

const Item = styled.li`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`

const Person = styled(Link)`
  display: flex;
  flex: 1;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  min-width: 0;
  padding: ${({ theme }) => theme.layout.space.xs} 0;

  div {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  strong,
  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const Empty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  text-align: center;

  a {
    color: ${({ theme }) => theme.colors.point};
    font-weight: 700;
  }
`

function FollowList() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'followers' ? 'followers' : 'following'
  const me = useAuthStore((s) => s.user)
  const follows = useFollows()
  const [users, setUsers] = useState(null)

  const owner = id === me.id ? me : users?.[id]
  const ids = tab === 'following' ? follows.followingOf(id) : follows.followersOf(id)
  const needed = [id, ...ids].join(',')

  useEffect(() => {
    let ignore = false
    getUsers(needed.split(',')).then((list) => {
      if (!ignore) setUsers(Object.fromEntries(list.map((u) => [u.id, u])))
    })
    return () => {
      ignore = true
    }
  }, [needed])

  const people = users ? ids.map((uid) => (uid === me.id ? me : users[uid])).filter(Boolean) : []

  return (
    <>
      <BackBar title={owner?.name ?? '팔로우'} fallback={toProfilePath(id, me.id)} />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        {owner?.name}님의 {tab === 'following' ? '팔로잉' : '팔로워'}
      </h1>
      <Tabs role="tablist" aria-label="팔로우 목록 종류">
        {TABS.map((t) => (
          <Tab
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            $on={tab === t.id}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
          >
            {t.label} {follows.ready ? (t.id === 'following' ? follows.followingOf(id) : follows.followersOf(id)).length : ''}
          </Tab>
        ))}
      </Tabs>

      {users && follows.ready && people.length === 0 && (
        <Empty>
          {tab === 'following' ? '아직 팔로우한 사람이 없어요.' : '아직 팔로워가 없어요.'}
          {id === me.id && tab === 'following' && (
            <>
              <br />
              <Link to="/search">검색에서 사람 찾기</Link>
            </>
          )}
        </Empty>
      )}

      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {people.map((u) => (
          <Item key={u.id}>
            <Person to={toProfilePath(u.id, me.id)}>
              <UserAvatar src={u.avatar} size={44} />
              <div>
                <strong>{u.name}</strong>
                <span>@{u.handle ?? u.id}</span>
              </div>
            </Person>
            <FollowButton userId={u.id} name={u.name} small />
          </Item>
        ))}
      </ul>
    </>
  )
}

export default FollowList
