// 테마 = JSON으로 표현 가능한 디자인 값만 담는다 (함수·스크립트 없음).
// 마켓 테마(themes.json의 design)도 이 모양을 그대로 따른다.
export const defaultTheme = {
  id: 'default',
  name: '기본',
  colors: {
    background: '#FFFFFF', // 앱 바탕
    surface: '#F6F5FB', // 카드·입력칸 바탕
    text: '#17151F', // 본문 글자
    subText: '#6B6880', // 보조 글자 (시각, 안내)
    border: '#E7E5F0', // 구분선
    point: '#6D5BFF', // 포인트색 (PRD 예시값)
    onPoint: '#FFFFFF', // 포인트색 위의 글자
  },
  font: {
    family:
      "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif",
  },
  background: {
    image: null, // 배경 이미지 경로 (없으면 단색)
  },
  iconStyle: 'line', // 아이콘 모양
  character: null, // 빈 화면·로딩에 나오는 캐릭터 이미지 경로
  composeButton: null, // 글쓰기(+) 버튼 이미지 (없으면 포인트색 동그라미 + 아이콘)
  defaultAvatar: null, // 프로필 이미지를 설정하지 않은 사람에게 보일 이미지 (없으면 테마 색 실루엣)
  navIcons: null, // 메뉴 아이콘 이미지 { home, theme, create, site, profile } (없으면 선 아이콘)
}

// 레이아웃 값은 테마로 바꾸지 않는다 (PRD: 레이아웃·메뉴 위치·버튼 크기 고정).
export const layout = {
  radius: { sm: '8px', md: '14px', lg: '20px', full: '999px' },
  space: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px' },
  // 글자 크기는 rem: 접근성 설정의 글자 크기(html font-size)에 따라 앱 전체가 함께 커진다
  fontSize: { sm: '0.8125rem', md: '0.9375rem', lg: '1.125rem', xl: '1.5rem' },
  mobileMax: '430px', // 모바일 화면 최대 폭
  wide: '1024px', // 이 폭 이상이면 좌측 메뉴
}

// 앱에 넘길 최종 theme 객체. layout은 항상 고정값으로 덮어써서 테마가 바꿀 수 없게 한다.
// a11y는 사용자 접근성 설정 (테마와 무관): { fontScale, reduceMotion }
export function buildTheme(design, a11y = { fontScale: 1, reduceMotion: false }) {
  return { ...design, layout, a11y }
}
