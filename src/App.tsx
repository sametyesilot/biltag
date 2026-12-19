import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

const Login = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })))
const Area = lazy(() => import('./pages/AreaPage').then((m) => ({ default: m.AreaPage })))
const Leaderboard = lazy(() =>
  import('./pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })),
)
const Wardrobe = lazy(() => import('./pages/WardrobePage').then((m) => ({ default: m.WardrobePage })))
const Teacher = lazy(() => import('./pages/TeacherPage').then((m) => ({ default: m.TeacherPage })))
const ParentReport = lazy(() =>
  import('./pages/ParentReportPage').then((m) => ({ default: m.ParentReportPage })),
)
const Themes = lazy(() => import('./pages/ThemesPage').then((m) => ({ default: m.ThemesPage })))
const Skills = lazy(() => import('./pages/SkillsPage').then((m) => ({ default: m.SkillsPage })))

export default function App() {
  return (
    <Suspense fallback={<p role="status">Yükleniyor…</p>}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/area/:areaId" element={<Area />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/wardrobe" element={<Wardrobe />} />
        <Route path="/teacher" element={<Teacher />} />
        <Route path="/rapor/:token" element={<ParentReport />} />
        <Route path="/temalar" element={<Themes />} />
        <Route path="/profil" element={<Skills />} />
        <Route path="/profile" element={<Navigate to="/profil" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
