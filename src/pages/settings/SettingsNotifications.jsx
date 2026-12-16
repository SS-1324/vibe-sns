import { useEffect, useState } from 'react'
import { getMutedTypes, setMutedTypes } from '../../api/notifications.js'
import BackBar from '../../components/BackBar.jsx'
import { Switch } from '../../components/SettingsUI.jsx'
import { Group, Notice } from '../../components/settingsStyles.js'
import { NOTIFICATION_TYPES } from '../../store/useSettingsStore.js'

// S24 알림 설정: 끈 종류의 알림은 알림 목록과 안 읽은 수에 나오지 않는다.
// 꺼 둔 종류는 서버 로그인이면 서버에, 데모 둘러보기면 이 브라우저에 저장한다 (api가 정한다).
function SettingsNotifications() {
  const [muted, setMuted] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    getMutedTypes()
      .then((list) => {
        if (!ignore) setMuted(list)
      })
      .catch((err) => {
        if (!ignore) {
          setMuted([])
          setError(err.message)
        }
      })
    return () => {
      ignore = true
    }
  }, [])

  const toggle = async (type) => {
    const before = muted
    const next = muted.includes(type) ? muted.filter((t) => t !== type) : [...muted, type]
    setMuted(next) // 바로 바꿔 보여 주고, 실패하면 되돌린다
    setError('')
    try {
      setMuted(await setMutedTypes(next))
    } catch (err) {
      setMuted(before)
      setError(err.message)
    }
  }

  return (
    <>
      <BackBar title="알림" fallback="/settings" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>알림 설정</h1>
      <Group>
        <h2>받을 알림</h2>
        <p>끈 종류의 알림은 알림 목록과 안 읽은 수에서 빠져요. 다시 켜면 다시 보여요.</p>
        {error && <Notice $ok={false}>{error}</Notice>}
        {muted &&
          NOTIFICATION_TYPES.map((t) => (
            <Switch
              key={t.id}
              title={t.label}
              desc={t.desc}
              checked={!muted.includes(t.id)}
              onChange={() => toggle(t.id)}
            />
          ))}
      </Group>
    </>
  )
}

export default SettingsNotifications
