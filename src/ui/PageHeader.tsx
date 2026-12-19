import type { ReactNode } from 'react'

/** İç sayfaların başlığı: giriş sayfasıyla aynı büyük, sıkı yazı. Sağ tarafa sayı ya da düğme alır. */
export function PageHeader({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-10 flex flex-col justify-between gap-6 sm:mb-14 lg:flex-row lg:items-end">
      <div>
        <h1 className="display max-w-[16ch] text-[clamp(2.4rem,5.4vw,4.5rem)] text-white">{title}</h1>
        {lead && <p className="mt-4 max-w-[46ch] text-base text-white/70 sm:text-lg">{lead}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-x-8 gap-y-4">{children}</div>}
    </header>
  )
}

/** Çerçevesiz sayı: büyük değer, altında ne olduğu. */
export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <p className="text-3xl font-semibold tracking-tight tabular-nums text-white">{value}</p>
      <p className="text-sm text-white/60">{label}</p>
    </div>
  )
}

/** Süzgeç düğmesinin ortak görünümü. */
export const chip = (active: boolean) =>
  `min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors ${
    active ? 'bg-white text-[#14102a]' : 'text-white/70 hover:bg-white/10 hover:text-white'
  }`

export const cta =
  'inline-flex min-h-12 w-fit cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-7 text-[15px] font-semibold text-[#14102a] transition-colors hover:bg-white/85 disabled:opacity-60'
