import BackBar from '../components/BackBar.jsx'

// S20 DM — 다음 태스크에서 채운다 (T27에서는 메뉴 연결만)
function Messages() {
  return (
    <>
      <BackBar title="DM" fallback="/" />
      <p style={{ padding: 16 }}>준비 중이에요.</p>
    </>
  )
}

export default Messages
