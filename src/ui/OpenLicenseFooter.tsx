import { Link } from 'react-router-dom'
import { Download, GraduationCap, Layers, Sparkles } from 'lucide-react'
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
    <footer className="relative z-10 border-t border-white/10 bg-[#070a12]/90 px-4 py-6 text-xs text-slate-400 md:px-8">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-indigo-300 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>{t('footer.license')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={downloadOpenContentBundle}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3.5 py-1.5 font-medium text-emerald-200 transition-colors hover:bg-emerald-500/22 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('footer.download')}</span>
          </button>

          <Link
            to="/teacher"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 font-medium text-slate-200 transition-colors hover:bg-white/12"
          >
            <GraduationCap className="h-3.5 w-3.5 text-sky-300" strokeWidth={1.5} aria-hidden="true" />
            <span>Öğretmen Paneli</span>
          </Link>

          <Link
            to="/temalar"
            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/12 px-3.5 py-1.5 font-medium text-indigo-200 transition-colors hover:bg-indigo-500/22"
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>{t('footer.themes')}</span>
          </Link>
        </div>
      </div>
    </footer>
  )
}
