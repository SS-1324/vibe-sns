import { useState } from 'react'
import { updateMyProfile } from '../../api/members.js'
import BackBar from '../../components/BackBar.jsx'
import { Field, Group, Notice, Primary } from '../../components/settingsStyles.js'
import { useAuthStore } from '../../store/useAuthStore.js'

// S29 프로필 편집: 이름 · 소개 (프로필 이미지는 T39). 서버에 저장하고, 저장하면 프로필 · 글에 바로 반영된다.
const BIO_MAX = 160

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
