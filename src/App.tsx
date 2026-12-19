import { TeacherPage } from './pages/TeacherPage'
import { ParentReportPage } from './pages/ParentReportPage'
import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginPage, MapPage, AreaPage, LeaderboardPage, WardrobePage } from './pages'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/map" element={<MapPage />} />
      <Route path="/area/:areaId" element={<AreaPage />} />
      <Route path="/leaderboard" element={<LeaderboardPage />} />
      <Route path="/wardrobe" element={<WardrobePage />} />
      <Route path="/teacher" element={<TeacherPage />} />
      <Route path="/rapor/:token" element={<ParentReportPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
