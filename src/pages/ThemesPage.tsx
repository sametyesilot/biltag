import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Layers, Sparkles } from 'lucide-react'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter, downloadOpenContentBundle } from '@/ui/OpenLicenseFooter'
import { accessibilityActions } from '@/ui/accessibility'

interface ThemeCardItem {
  code: string
  group: 1 | 2 | 3
  title: string
  description: string
  owner: string
  actionLabel: string
  to?: string
  actionType?: 'settings' | 'download'
}

const THEME_GROUPS = [
  { id: 0 as const, label: 'Tümü (20)' },
  { id: 1 as const, label: '1 · Engelsiz Erişim (8)' },
  { id: 2 as const, label: '2 · Her Öğrenciye Kendi Yolu · ANA ODAK (8)' },
  { id: 3 as const, label: '3 · Adil Ekosistem (4)' },
]

const THEME_CARDS: ThemeCardItem[] = [
  // Group 1 — Engelsiz Erişim
  {
    code: '1.01',
    group: 1,
    title: 'Erişilebilir Öğrenme',
    description:
      'Sesli okuma (Web Speech API en-US), canlı altyazı, yüksek kontrast, disleksi dostu font, azaltılmış hareket ve klavye odağı.',
    owner: 'yunusanti',
    actionLabel: 'Erişilebilirlik Panelini Aç',
    actionType: 'settings',
  },
  {
    code: '1.02',
    group: 1,
    title: 'Dezavantajlı Bölgelere Erişim',
    description:
      'Hafif Mod: zayıf cihaz/yavaş internet için düşük veri ve 256px thumbnail tabanlı sade görünüm.',
    owner: 'sametanti',
    actionLabel: 'Oda Alanında Gör',
    to: '/area/room',
  },
  {
    code: '1.03',
    group: 1,
    title: 'Kriz Anında Kesintisiz Eğitim',
    description:
      'Çevrimdışı mod (PWA): içerikler yerel önbellekte, görevler internetsiz çözülür ve bağlantı gelince eşitlenir.',
    owner: 'sametcodex',
    actionLabel: 'Günün Rotasına Git',
    to: '/map',
  },
  {
    code: '1.04',
    group: 1,
    title: 'Dil Bariyerini Aşmak',
    description:
      'Türkçe, İngilizce, Arapça (RTL sağdan sola) ve Ukraynaca arayüz ve görev açıklamaları.',
    owner: 'yunusanti + claude',
    actionLabel: 'Dil Seçicisini Aç',
    actionType: 'settings',
  },
  {
    code: '1.05',
    group: 1,
    title: 'Kız Çocuklarının Eğitimi',
    description:
      'Güvenli oda: takma ad, fotoğrafsız 3D avatar, moderasyonlu sohbet ve çeşitli kadın rol model NPC’ler.',
    owner: 'sametcodex + claude',
    actionLabel: 'Avatar Dolabına Git',
    to: '/wardrobe',
  },
  {
    code: '1.06',
    group: 1,
    title: 'Açık Eğitim Kaynakları',
    description:
      'Tüm alan senaryoları, kelimeler ve testler CC BY 4.0 açık JSON formatında indirilebilir.',
    owner: 'claude + yunusanti',
    actionLabel: 'CC BY 4.0 JSON İndir',
    actionType: 'download',
  },
  {
    code: '1.07',
    group: 1,
    title: 'Sanal Laboratuvar',
    description:
      '10 gerçek hayat mekânı güvenli birer 3D İngilizce dil laboratuvarı olarak çalışır.',
    owner: 'Ürünün Özü',
    actionLabel: 'Pizzacı Laboratuvarı',
    to: '/area/pizzeria',
  },
  {
    code: '1.08',
    group: 1,
    title: 'Erken Çocukluk Eğitimi',
    description:
      'Resim + ses odaklı görsel nesne tanıma ve tıklayınca İngilizce telaffuz duyma deneyimi.',
    owner: 'sametanti + claude',
    actionLabel: 'Oda 3D Eşyaları',
    to: '/area/room',
  },

  // Group 2 — Her Öğrenciye Kendi Yolu (ANA ODAK)
  {
    code: '2.01',
    group: 2,
    title: 'Kişiselleştirilmiş Eğitim',
    description:
      'Girişte A1→B2 seviye testi ve öğrencinin seviyesine göre şekillenen senaryo akışı.',
    owner: 'yunuscodex + yunusanti',
    actionLabel: 'Seviye Testine Git',
    to: '/',
  },
  {
    code: '2.02',
    group: 2,
    title: 'Ücretsiz Sınav Hazırlığı',
    description:
      'Kütüphane alanında süreli ücretsiz YDS / YKS-Dil Sınav Köşesi ve konu bazlı başarı analizi.',
    owner: 'claude + yunusanti',
    actionLabel: 'Kütüphane Sınav Köşesi',
    to: '/area/library?exam=1',
  },
  {
    code: '2.03',
    group: 2,
    title: 'Görünmeyen Yetenekler',
    description:
      'Dinleme, kelime, diyalog ve okuma becerilerinde güçlü yön radar grafiği ve yetenek rozetleri.',
    owner: 'yunuscodex + yunusanti',
    actionLabel: 'Yetenek Profilini Aç',
    to: '/profile',
  },
  {
    code: '2.04',
    group: 2,
    title: 'Herkese Bir Mentor',
    description:
      'Her alanda tek tıkla açılan Mentor paneli: kalıplar, telaffuz ve kelime ipuçları.',
    owner: 'yunusanti + sametcodex',
    actionLabel: 'Kafe Alanında Mentoru Aç',
    to: '/area/cafe?mentor=1',
  },
  {
    code: '2.05',
    group: 2,
    title: 'Okul Terkini Önleme',
    description:
      'Günlük seri, görsel fiziksel ilerleme, geri dönüş motivasyonu ve 5 kişilik sosyal çalışma odaları.',
    owner: 'yunuscodex + sametcodex',
    actionLabel: 'Liderlik Tablosu',
    to: '/leaderboard',
  },
  {
    code: '2.06',
    group: 2,
    title: 'Duygusal ve Sosyal Destek',
    description:
      'Girişte 5 emojili ruh hali check-in’i; zor günlerde düşük stresli A1 kolay görev önerisi ve olumlu oda tepkileri.',
    owner: 'yunusanti',
    actionLabel: 'Ruh Hali Check-in',
    to: '/',
  },
  {
    code: '2.07',
    group: 2,
    title: 'Mesleki ve Teknik Eğitim',
    description:
      'Kafe, market, eczane ve kütüphane mekânlarında iş hayatı diyalogları ve mesleki kalıplar.',
    owner: 'claude',
    actionLabel: 'Eczane Alanına Git',
    to: '/area/pharmacy',
  },
  {
    code: '2.08',
    group: 2,
    title: 'Hayat Boyu Öğrenme',
    description:
      'Sabah odadan akşam eczaneye kadar her yaş için A1→B2 günlük hayat rotası.',
    owner: 'Ürünün Özü',
    actionLabel: '10 Duraklı Rota',
    to: '/map',
  },

  // Group 3 — Adil ve Güçlü Eğitim Ekosistemi
  {
    code: '3.01',
    group: 3,
    title: 'Öğretmeni Güçlendiren YZ',
    description:
      'Sınıf ilerleme takibi, en çok hata yapılan kelimeler ve riskli öğrenci erken uyarısı.',
    owner: 'sametcodex + sametanti',
    actionLabel: 'Genel Sıralama & İlerleme',
    to: '/leaderboard',
  },
  {
    code: '3.02',
    group: 3,
    title: 'Ailenin Eğitime Katılımı',
    description:
      'Öğrencinin paylaşabildiği haftalık özet ve güçlü yön yetenek profili.',
    owner: 'sametcodex + sametanti',
    actionLabel: 'Yetenek Özeti',
    to: '/profile',
  },
  {
    code: '3.03',
    group: 3,
    title: 'Dijital Okuryazarlık',
    description:
      'Oda / Setup alanında teknoloji ve dijital güvenlik İngilizcesi senaryoları.',
    owner: 'claude',
    actionLabel: 'Oda / Setup Alanı',
    to: '/area/room',
  },
  {
    code: '3.04',
    group: 3,
    title: 'Adil Yapay Zekâ',
    description:
      'Kazanmak için para yok, maksimum %25 bonus sınırı ve her ödülde "Neden bu puan?" şeffaf hesaplama.',
    owner: 'yunusanti + yunuscodex',
    actionLabel: 'Oda Görevlerinde Gör',
    to: '/area/room',
  },
]

export function ThemesPage() {
  const navigate = useNavigate()
  const [groupFilter, setGroupFilter] = useState<0 | 1 | 2 | 3>(0)

  const visibleCards =
    groupFilter === 0 ? THEME_CARDS : THEME_CARDS.filter((c) => c.group === groupFilter)

  function handleAction(card: ThemeCardItem) {
    if (card.actionType === 'settings') {
      accessibilityActions.setPanelOpen(true)
      return
    }
    if (card.actionType === 'download') {
      downloadOpenContentBundle()
      return
    }
    if (card.to) {
      navigate(card.to)
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-[#070a12] text-slate-50">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-0 top-0 h-[28rem] w-[28rem] rounded-full bg-indigo-600/16 blur-[140px]" />
        <div className="absolute right-0 bottom-1/4 h-[26rem] w-[26rem] rounded-full bg-emerald-500/12 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-28 md:px-8">
        <header className="mb-10 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/35 bg-indigo-500/12 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-indigo-200">
            <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Jüri Turu · 20 Alt Başlık Eşlemesi</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl font-[var(--font-heading)]">
            Yapay Zekâ ile Eğitimde Eşitlik Haritası
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Ana odağımız <strong className="text-emerald-300">Alt Tema 2 — Her Öğrenciye Kendi Yolu</strong>.
            Bunun yanında tüm 3 ana tema ve 20 alt başlığın her birine üründe çalışan gerçek bir
            karşılık ekledik — her karttan doğrudan canlı özelliğe geçebilirsin.
          </p>
        </header>

        {/* Filter Pills */}
        <div className="mb-8 flex flex-wrap gap-2">
          {THEME_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(g.id)}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                groupFilter === g.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* 20 Theme Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCards.map((card) => {
            const isCoreFocus = card.group === 2
            return (
              <article
                key={card.code}
                className={`flex flex-col justify-between gap-4 rounded-[1.5rem] border p-5 transition-colors ${
                  isCoreFocus
                    ? 'border-emerald-400/30 bg-emerald-500/[0.07]'
                    : 'border-white/10 bg-[#101727]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold font-[var(--font-mono)] ${
                        isCoreFocus
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
                      }`}
                    >
                      {isCoreFocus && <Sparkles className="h-3 w-3" strokeWidth={1.5} />}
                      {card.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" strokeWidth={1.75} />
                      {card.owner}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-white font-[var(--font-heading)]">
                    {card.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-300">{card.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleAction(card)}
                  className="group inline-flex w-fit items-center gap-2 rounded-full border border-white/14 bg-white/[0.06] pl-4 pr-2 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-600 cursor-pointer"
                >
                  <span>{card.actionLabel}</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/12 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </span>
                </button>
              </article>
            )
          })}
        </section>
      </main>

      <OpenLicenseFooter />
    </div>
  )
}
