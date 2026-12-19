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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
