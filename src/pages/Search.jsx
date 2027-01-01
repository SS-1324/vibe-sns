import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { getPopularThemes, searchAll } from '../api/search.js'
import { getUsers, handleOf, toProfilePath } from '../api/users.js'
import FollowButton from '../components/FollowButton.jsx'
import Highlight from '../components/Highlight.jsx'
import Icon from '../components/Icon.jsx'
import Price from '../components/Price.jsx'
import ThemeCard from '../components/ThemeCard.jsx'
import ThemePreview from '../components/ThemePreview.jsx'
import { LoadFailed } from '../components/TimelineExtras.jsx'
import TimeAgo from '../components/TimeAgo.jsx'
import UserAvatar from '../components/UserAvatar.jsx'
import { useAuthStore } from '../store/useAuthStore.js'
import { useSearchStore } from '../store/useSearchStore.js'

// S18 검색: 사람 · 글 · 테마 탭. 검색어와 탭은 주소(?q=&tab=)에 담아 뒤로 가기에도 남게 한다.
// 입력 전에는 최근 검색어와 인기 테마를 보여 준다.
const TABS = [
  { id: 'users', label: '사람' },
  { id: 'posts', label: '글' },
  { id: 'themes', label: '테마' },
]

const Bar = styled.form`
  position: sticky;
  top: 56px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.sm} ${({ theme }) => theme.layout.space.md};
  background: ${({ theme }) => theme.colors.background};
`

const Field = styled.label`
  flex: 1;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.sm};
  min-height: 44px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.subText};

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }
`

const Clear = styled.button`
  display: flex;
  padding: 4px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: ${({ theme }) => theme.colors.subText};
`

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

const Section = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.layout.space.sm};
  padding: ${({ theme }) => theme.layout.space.md};

  h2 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0;
    font-size: ${({ theme }) => theme.layout.fontSize.md};
  }

  h2 button {
    border: 0;
    background: transparent;
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }
`

const Chips = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.layout.space.sm};
  margin: 0;
  padding: 0;
  list-style: none;
`

const Chip = styled.li`
  display: flex;
  align-items: center;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};

  button {
    min-height: 34px;
    border: 0;
    background: transparent;
    color: ${({ theme }) => theme.colors.text};
    font: inherit;
  }

  button:first-child {
    padding: 0 4px 0 12px;
  }

  button:last-child {
    display: flex;
    padding: 0 8px 0 4px;
    color: ${({ theme }) => theme.colors.subText};
  }
`

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.layout.space.sm};
`

const Row = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};
  padding: ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  &:hover {
    background: ${({ theme }) => theme.colors.surface};
  }
`

const RowText = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  strong,
  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span,
  small {
    color: ${({ theme }) => theme.colors.subText};
    font-size: ${({ theme }) => theme.layout.fontSize.sm};
  }

  p {
    display: -webkit-box;
    margin: 2px 0 0;
    overflow: hidden;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    line-height: 1.5;
    word-break: break-word;
  }
`

// 사람 결과: 프로필 링크 + 팔로우 버튼 (버튼을 링크 안에 넣지 않으려고 나란히 둔다)
const PersonRow = styled.div`
  display: flex;
  align-items: center;
  padding-right: ${({ theme }) => theme.layout.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  > a {
    flex: 1;
    min-width: 0;
    border-bottom: 0;
  }
`

const Thumb = styled.div`
  flex-shrink: 0;
  width: 64px;
`

const Empty = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.layout.space.lg} ${({ theme }) => theme.layout.space.md};
  color: ${({ theme }) => theme.colors.subText};
  text-align: center;
`

function Search() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const q = params.get('q') ?? ''
  // 입력칸의 글자는 여기에 따로 둔다. 주소는 한 박자 늦게 바뀌어서, 주소 값을 그대로 쓰면 조합 중인 한글이 깨진다.
  const [text, setText] = useState(q)
  // 내가 친 것이 아니라 메뉴 · 뒤로 가기로 주소가 바뀌었을 때만 주소의 검색어를 입력칸에 옮긴다
  const [seenKey, setSeenKey] = useState(location.key)
  if (location.key !== seenKey) {
    setSeenKey(location.key)
    if (!location.state?.typed) setText(q)
  }
  const tab = params.get('tab') ?? 'users'
  const me = useAuthStore((s) => s.user)
  const { recent, addRecent, removeRecent, clearRecent } = useSearchStore()
  const [result, setResult] = useState({ key: null, data: null })
  const [attempt, setAttempt] = useState(0) // "다시 시도"를 누른 횟수
  const [extra, setExtra] = useState({ popular: [], users: {} })

  // 입력 전 추천 · 작성자 이름 (한 번만)
  useEffect(() => {
    Promise.all([getPopularThemes(), getUsers()]).then(([popular, list]) =>
      setExtra({ popular, users: Object.fromEntries(list.map((u) => [u.id, u])) }),
    )
  }, [])

  // 검색어가 바뀔 때마다 검색 (늦게 도착한 옛 결과는 버린다)
  useEffect(() => {
    let ignore = false
    searchAll(q)
      .then((data) => {
        if (!ignore) setResult({ key: q, data })
      })
      .catch(() => {
        if (!ignore) setResult({ key: q, data: null, failed: true })
      })
    return () => {
      ignore = true
    }
  }, [q, attempt])

  const update = (next) =>
    setParams({ ...Object.fromEntries(params), q: text, ...next }, { replace: true, state: { typed: true } })
  const changeText = (value) => {
    setText(value)
    update({ q: value })
  }
  const submit = (e) => {
    e.preventDefault()
    addRecent(q)
    e.currentTarget.querySelector('input')?.blur()
  }
  const remember = () => addRecent(q)

  const data = result.key === q ? result.data : null
  const lists = data

  return (
    <>
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        검색
      </h1>
      <Bar role="search" onSubmit={submit}>
        <Field>
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="검색어"
            placeholder="사람, 글, 테마 검색"
            value={text}
            enterKeyHint="search"
            onChange={(e) => changeText(e.target.value)}
          />
          {text && (
            <Clear type="button" aria-label="검색어 지우기" onClick={() => changeText('')}>
              <Icon name="close" size={18} />
            </Clear>
          )}
        </Field>
      </Bar>

      {!q.trim() && (
        <>
          <Section aria-label="최근 검색어">
            <h2>
              최근 검색어
              {recent.length > 0 && (
                <button type="button" onClick={clearRecent}>
                  모두 지우기
                </button>
              )}
            </h2>
            {recent.length === 0 ? (
              <Empty style={{ padding: 0, textAlign: 'left' }}>아직 검색한 단어가 없어요.</Empty>
            ) : (
              <Chips>
                {recent.map((word) => (
                  <Chip key={word}>
                    <button type="button" onClick={() => changeText(word)}>
                      {word}
                    </button>
                    <button type="button" aria-label={`최근 검색어 ${word} 지우기`} onClick={() => removeRecent(word)}>
                      <Icon name="close" size={14} />
                    </button>
                  </Chip>
                ))}
              </Chips>
            )}
          </Section>
          <Section aria-label="인기 테마">
            <h2>지금 인기 있는 테마</h2>
            <Grid>
              {extra.popular.map((t) => (
                <ThemeCard key={t.id} theme={t} creatorName={extra.users[t.creatorId]?.name} />
              ))}
            </Grid>
          </Section>
        </>
      )}

      {q.trim() && (
        <>
          <Tabs role="tablist" aria-label="검색 결과 종류">
            {TABS.map((t) => (
              <Tab
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                $on={tab === t.id}
                onClick={() => update({ tab: t.id })}
              >
                {t.label} {lists ? lists[t.id].length : ''}
              </Tab>
            ))}
          </Tabs>

          {result.key === q && result.failed && <LoadFailed onRetry={() => setAttempt(attempt + 1)} />}
          {lists && lists[tab].length === 0 && <Empty>‘{q.trim()}’에 맞는 결과가 없어요.</Empty>}

          {lists &&
            tab === 'users' &&
            lists.users.map((u) => (
              <PersonRow key={u.id}>
              <Row to={toProfilePath(u.id, me.id)} onClick={remember}>
                <UserAvatar src={u.avatar} size={44} />
                <RowText>
                  <strong>
                    <Highlight text={u.name} query={q} />
                  </strong>
                  <span>
                    @<Highlight text={u.id === me.id ? handleOf(me) : handleOf(u)} query={q} />
                  </span>
                  {u.bio && (
                    <small>
                      <Highlight text={u.bio} query={q} />
                    </small>
                  )}
                </RowText>
              </Row>
              <FollowButton userId={u.id} name={u.name} small />
              </PersonRow>
            ))}

          {lists &&
            tab === 'posts' &&
            lists.posts.map((p) => {
              const author = p.authorId === me.id ? me : extra.users[p.authorId]
              return (
                <Row key={p.id} to={`/posts/${p.id}`} onClick={remember}>
                  <UserAvatar src={author?.avatar} size={36} />
                  <RowText>
                    <span>
                      <b>{author?.name ?? p.authorId}</b> · <TimeAgo iso={p.createdAt} />
                    </span>
                    <p>
                      <Highlight text={p.text} query={q} />
                    </p>
                  </RowText>
                </Row>
              )
            })}

          {lists &&
            tab === 'themes' &&
            lists.themes.map((t) => (
              <Row key={t.id} to={`/themes/${t.id}`} onClick={remember}>
                <Thumb>
                  <ThemePreview design={t.design} size="mini" />
                </Thumb>
                <RowText>
                  <strong>
                    <Highlight text={t.name} query={q} />
                  </strong>
                  <small>
                    <Highlight text={t.description} query={q} />
                  </small>
                  <Price value={t.price} />
                </RowText>
              </Row>
            ))}
        </>
      )}
    </>
  )
}

export default Search
