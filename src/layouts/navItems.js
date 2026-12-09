// 메뉴 목록 (PRD v1.2)
// 하단 탭(모바일): 홈 · 검색 · 만들기 · DM · 프로필
export const TAB_ITEMS = [
  { to: '/', label: '홈', icon: 'home', end: true },
  { to: '/search', label: '검색', icon: 'search' },
  { to: '/compose', label: '만들기', icon: 'create' },
  { to: '/messages', label: 'DM', icon: 'dm' },
  { to: '/profile', label: '프로필', icon: 'profile' },
]

// 좌측 메뉴(넓은 화면): 세로 공간이 넉넉해서 전부 둔다
export const SIDE_ITEMS = [
  { to: '/', label: '홈', icon: 'home', end: true },
  { to: '/search', label: '검색', icon: 'search' },
  { to: '/themes', label: '테마', icon: 'theme' },
  { to: '/compose', label: '만들기', icon: 'create' },
  { to: '/messages', label: 'DM', icon: 'dm' },
  { to: '/sites', label: '내 웹', icon: 'site' },
  { to: '/notifications', label: '알림', icon: 'bell' },
  { to: '/profile', label: '프로필', icon: 'profile' },
  { to: '/settings', label: '설정', icon: 'settings' },
]
