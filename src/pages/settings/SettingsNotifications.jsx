import BackBar from '../../components/BackBar.jsx'
import { Switch } from '../../components/SettingsUI.jsx'
import { Group } from '../../components/settingsStyles.js'
import { NOTIFICATION_TYPES, useSettingsStore } from '../../store/useSettingsStore.js'

// S24 알림 설정: 끈 종류의 알림은 알림 목록에 나오지 않는다
function SettingsNotifications() {
  const mutedTypes = useSettingsStore((s) => s.mutedTypes)
  const toggleType = useSettingsStore((s) => s.toggleType)

  return (
    <>
      <BackBar title="알림" fallback="/settings" />
      <h1 style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>알림 설정</h1>
      <Group>
        <h2>받을 알림</h2>
        <p>끈 종류의 알림은 알림 목록에 보이지 않아요. 다시 켜면 다시 보여요.</p>
        {NOTIFICATION_TYPES.map((t) => (
          <Switch
            key={t.id}
            title={t.label}
            desc={t.desc}
            checked={!mutedTypes.includes(t.id)}
            onChange={() => toggleType(t.id)}
          />
        ))}
      </Group>
    </>
  )
}

export default SettingsNotifications
