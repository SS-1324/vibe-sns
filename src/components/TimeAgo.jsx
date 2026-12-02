// 작성 시각을 "방금 / n분 전 / n시간 전 / n일 전 / 날짜"로 보여 준다.
function format(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return '방금'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`
  const d = new Date(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일`
}

function TimeAgo({ iso }) {
  return <time dateTime={iso}>{format(iso)}</time>
}

export default TimeAgo
