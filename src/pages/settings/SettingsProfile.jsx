import { useRef, useState } from 'react'
import styled from 'styled-components'
import { PROFILE_IMAGE_LIMIT, removeMyAvatar, updateMyProfile, uploadMyAvatar } from '../../api/members.js'
import BackBar from '../../components/BackBar.jsx'
import UserAvatar from '../../components/UserAvatar.jsx'
import { Field, Group, Notice, Primary } from '../../components/settingsStyles.js'
import { useAuthStore } from '../../store/useAuthStore.js'

// S29 프로필 편집: 프로필 이미지 · 이름 · 소개. 서버에 저장하고, 저장하면 프로필 · 글에 바로 반영된다.
const BIO_MAX = 160

const PhotoRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.layout.space.md};

  > div {
    display: flex;
    flex-wrap: wrap;
    gap: ${({ theme }) => theme.layout.space.sm};
  }
`

const SmallButton = styled.button`
  min-height: 40px;
  padding: 0 ${({ theme }) => theme.layout.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.layout.radius.full};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font: inherit;
  font-weight: 700;
`

// 사진 고르기 → 화면에서 형식 · 용량을 먼저 보고 → 서버가 다시 검사해 저장
function PhotoForm({ disabled }) {
  const me = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateUser)
  const inputRef = useRef(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  const run = async (job, okText) => {
    setBusy(true)
    setResult(null)
    try {
      const member = await job()
      updateUser({ avatar: member.avatar ?? null })
      setResult({ ok: true, text: okText })
    } catch (error) {
      setResult({ ok: false, text: error.fieldErrors?.image ?? error.message })
    }
    setBusy(false)
  }

  const onPick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = '' // 같은 파일을 다시 골라도 다시 올릴 수 있게
    if (!file) return
    if (!PROFILE_IMAGE_LIMIT.types.includes(file.type)) return setResult({ ok: false, text: 'JPG · PNG 사진만 올릴 수 있어요.' })
    if (file.size > PROFILE_IMAGE_LIMIT.maxBytes) return setResult({ ok: false, text: '사진은 5MB까지 올릴 수 있어요.' })
    run(() => uploadMyAvatar(file), '프로필 사진을 바꿨어요.')
  }

  return (
    <>
      <PhotoRow>
        <UserAvatar src={me.avatar} size={72} />
        <div>
          <SmallButton type="button" disabled={disabled || busy} onClick={() => inputRef.current?.click()}>
            {busy ? '올리는 중…' : '사진 바꾸기'}
          </SmallButton>
          {me.avatar && (
            <SmallButton
              type="button"
              disabled={disabled || busy}
              onClick={() => run(removeMyAvatar, '프로필 사진을 지웠어요.')}
            >
              사진 지우기
            </SmallButton>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          aria-label="프로필 사진 고르기"
          onChange={onPick}
        />
      </PhotoRow>
      <small>JPG · PNG, 5MB까지. 촬영 위치 같은 사진 속 정보는 지우고 저장해요.</small>
      {result && <Notice $ok={result.ok}>{result.text}</Notice>}
    </>
  )
}

function SettingsProfile() {
  const me = useAuthStore((s) => s.user)
  const mode = useAuthStore((s) => s.mode)
  const updateUser = useAuthStore((s) => s.updateUser)
  const [form, setForm] = useState({ name: me.name ?? '', bio: me.bio ?? '' })
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const isServer = mode === 'server'

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    setResult(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) return setResult({ ok: false, text: '이름을 입력해 주세요.' })
    setBusy(true)
    try {
      const member = await updateMyProfile({ name, bio: form.bio.trim() })
      updateUser({ name: member.name, bio: member.bio ?? '' })
      setForm({ name: member.name, bio: member.bio ?? '' })
      setResult({ ok: true, text: '프로필을 저장했어요.' })
    } catch (error) {
      const fields = error.fieldErrors ?? {}
      setResult({ ok: false, text: fields.name ?? fields.bio ?? error.message })
    }
    setBusy(false)
  }

  return (
    <>
      <BackBar title="프로필 편집" fallback="/profile" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        프로필 편집
      </h1>
      {!isServer && (
        <Group>
          <Notice $ok={false}>데모 둘러보기에서는 프로필을 바꿀 수 없어요. 회원가입하고 로그인하면 바꿀 수 있어요.</Notice>
        </Group>
      )}
      <Group aria-label="프로필 사진">
        <h2>프로필 사진</h2>
        <PhotoForm disabled={!isServer} />
      </Group>
      <Group as="form" onSubmit={submit} noValidate aria-label="이름과 소개">
        <h2>이름 · 소개</h2>
        <Field>
          이름
          <input value={form.name} maxLength={30} onChange={set('name')} disabled={!isServer} />
        </Field>
        <Field>
          소개
          <textarea
            value={form.bio}
            maxLength={BIO_MAX}
            rows={4}
            onChange={set('bio')}
            disabled={!isServer}
            aria-describedby="bio-count"
          />
          <small id="bio-count">
            {form.bio.length} / {BIO_MAX}자
          </small>
        </Field>
        {result && <Notice $ok={result.ok}>{result.text}</Notice>}
        <Primary type="submit" disabled={busy || !isServer}>
          {busy ? '저장하는 중…' : '저장하기'}
        </Primary>
      </Group>
    </>
  )
}

export default SettingsProfile
