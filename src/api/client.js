// 가짜 서버 응답. 실제 API로 바꿀 때는 각 api 파일의 함수 안쪽만 fetch로 바꾼다.
const DELAY_MS = 150

// 네트워크처럼 잠깐 기다린 뒤, 원본 mock이 바뀌지 않도록 복사본을 돌려준다.
export function respond(data) {
  return new Promise((resolve) => {
    setTimeout(() => resolve(structuredClone(data)), DELAY_MS)
  })
}

// 찾는 항목이 없을 때 화면이 "없음" 처리를 할 수 있게 null을 돌려준다.
export function respondOne(list, id) {
  return respond(list.find((item) => item.id === id) ?? null)
}
