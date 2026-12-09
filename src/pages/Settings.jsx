import BackBar from '../components/BackBar.jsx'

// S22 설정 — 다음 태스크에서 채운다 (T27에서는 메뉴 연결만)
function Settings() {
  return (
    <>
      <BackBar title="설정" fallback="/" />
      <p style={{ padding: 16 }}>준비 중이에요.</p>
    </>
  )
}

export default Settings
