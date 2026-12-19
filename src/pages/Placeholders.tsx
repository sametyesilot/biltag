import { Link, useParams } from 'react-router-dom'

function Page({ title }: { title: string }) {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="mb-6 text-3xl font-bold">{title}</h1>
      <nav className="flex flex-wrap gap-5 underline">
        <Link to="/">Giriş</Link>
        <Link to="/map">Günün rotası</Link>
        <Link to="/area/room">Odam</Link>
        <Link to="/leaderboard">Sıralama</Link>
        <Link to="/wardrobe">Dolap</Link>
      </nav>
    </main>
  )
}

export const LoginPage = () => <Page title="EduLife" />
export const MapPage = () => <Page title="Günün rotası" />
export const LeaderboardPage = () => <Page title="Liderlik tablosu" />
export const WardrobePage = () => <Page title="Dolap" />
export function AreaPage() {
  const { areaId } = useParams()
  return <Page title={areaId ?? 'Alan'} />
}
