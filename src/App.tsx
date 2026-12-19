import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from './pages/RequireAuth'
import { hideSplashWhenReady, PageLoader } from './ui/PageLoader'

const Landing = lazy(() => import('./pages/landing/LandingPage').then((m) => ({ default: m.LandingPage })))
const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })))
const Placement = lazy(() => import('./pages/PlacementPage').then((m) => ({ default: m.PlacementPage })))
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
  // A page that is ready at once never shows PageLoader, so nothing else would hide the opening screen.
  useEffect(hideSplashWhenReady, [])
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/map" element={<RequireAuth><MapPage /></RequireAuth>} />
        <Route path="/area/:areaId" element={<RequireAuth><Area /></RequireAuth>} />
        <Route path="/seviye" element={<RequireAuth><Placement /></RequireAuth>} />
        <Route path="/leaderboard" element={<RequireAuth><Leaderboard /></RequireAuth>} />
        <Route path="/wardrobe" element={<RequireAuth><Wardrobe /></RequireAuth>} />
        <Route path="/teacher" element={<RequireAuth><Teacher /></RequireAuth>} />
        <Route path="/rapor/:token" element={<ParentReport />} />
        <Route path="/temalar" element={<RequireAuth><Themes /></RequireAuth>} />
        <Route path="/profil" element={<RequireAuth><Skills /></RequireAuth>} />
        <Route path="/profile" element={<Navigate to="/profil" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
