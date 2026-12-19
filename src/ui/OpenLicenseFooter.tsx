import { Link } from 'react-router-dom'
import { getAllAreas, getPlacementQuestions, getWardrobeItems } from './contentLoader'
import { useI18n } from './i18n'

export function downloadOpenContentBundle() {
  const payload = {
    license: 'CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)',
    project: 'EduLife — 3D Multiplayer English Learning Platform',
    exportedAt: new Date().toISOString(),
    areas: getAllAreas(),
    placement: getPlacementQuestions(),
    wardrobe: getWardrobeItems(),
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'biltag-open-content-cc-by-4.0.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function OpenLicenseFooter() {
  const { t } = useI18n()

  return (
    <footer className="relative z-10 border-t border-white/[0.08] px-5 py-8 text-sm text-white/60 md:px-10">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p>{t('footer.license')}</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <button
            type="button"
            onClick={downloadOpenContentBundle}
            className="min-h-10 cursor-pointer hover:text-white"
          >
            {t('footer.download')}
          </button>
          <Link to="/teacher" className="py-2 hover:text-white">
            Öğretmen Paneli
          </Link>
        </div>
      </div>
    </footer>
  )
}
