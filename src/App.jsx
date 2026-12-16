import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './layouts/AppLayout.jsx'
import RequireAuth from './layouts/RequireAuth.jsx'
import Welcome from './pages/Welcome.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Home from './pages/Home.jsx'
import PostDetail from './pages/PostDetail.jsx'
import Compose from './pages/Compose.jsx'
import ThemeMarket from './pages/ThemeMarket.jsx'
import ThemeDetail from './pages/ThemeDetail.jsx'
import MyThemes from './pages/MyThemes.jsx'
import Creator from './pages/Creator.jsx'
import Sites from './pages/Sites.jsx'
import SiteNew from './pages/SiteNew.jsx'
import SiteEdit from './pages/SiteEdit.jsx'
import Profile from './pages/Profile.jsx'
import UserProfile from './pages/UserProfile.jsx'
import Search from './pages/Search.jsx'
import FollowList from './pages/FollowList.jsx'
import Messages from './pages/Messages.jsx'
import Chat from './pages/Chat.jsx'
import Settings from './pages/Settings.jsx'
import SettingsProfile from './pages/settings/SettingsProfile.jsx'
import SettingsAccount from './pages/settings/SettingsAccount.jsx'
import SettingsNotifications from './pages/settings/SettingsNotifications.jsx'
import SettingsAccessibility from './pages/settings/SettingsAccessibility.jsx'
import SettingsHelp from './pages/settings/SettingsHelp.jsx'
import SettingsTerms from './pages/settings/SettingsTerms.jsx'
import Notifications from './pages/Notifications.jsx'
import Premium from './pages/Premium.jsx'
import Checkout from './pages/Checkout.jsx'

// 화면 목록은 PRD 2절 S1~S16과 1:1로 맞춘다.
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 메뉴 없이 보이는 화면 */}
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        {/* 약관은 가입 전에도 볼 수 있어야 한다 */}
        <Route path="/terms" element={<SettingsTerms fallback="/signup" />} />

        {/* 하단 탭 / 좌측 메뉴가 있는 화면 (로그인 필요) */}
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/posts/:id" element={<PostDetail />} />
            <Route path="/compose" element={<Compose />} />
            <Route path="/themes" element={<ThemeMarket />} />
            <Route path="/themes/mine" element={<MyThemes />} />
            <Route path="/themes/:id" element={<ThemeDetail />} />
            <Route path="/creator" element={<Creator />} />
            <Route path="/sites" element={<Sites />} />
            <Route path="/sites/new" element={<SiteNew />} />
            <Route path="/sites/:id/edit" element={<SiteEdit />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/users/:id" element={<UserProfile />} />
            <Route path="/users/:id/follows" element={<FollowList />} />
            <Route path="/search" element={<Search />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:userId" element={<Chat />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/settings/profile" element={<SettingsProfile />} />
            <Route path="/settings/account" element={<SettingsAccount />} />
            <Route path="/settings/notifications" element={<SettingsNotifications />} />
            <Route path="/settings/accessibility" element={<SettingsAccessibility />} />
            <Route path="/settings/help" element={<SettingsHelp />} />
            <Route path="/settings/terms" element={<SettingsTerms />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/premium/checkout" element={<Checkout />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
