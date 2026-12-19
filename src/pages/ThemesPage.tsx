import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowUpRight,
  Baby,
  Compass,
  Download,
  Gauge,
  HeartHandshake,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { useKidsMode } from '@/three/kidsMode'
import { useLiteMode } from '@/three/lite/useLiteMode'
import { FloatingNav } from '@/ui/FloatingNav'
import { OpenLicenseFooter, downloadOpenContentBundle } from '@/ui/OpenLicenseFooter'
import { accessibilityActions } from '@/ui/accessibility'

type ThemeGroupId = 'all' | '1' | '2' | '3'

interface SubThemeCard {
  code: string
  group: '1' | '2' | '3'
  title: string
  feature: string
  description: string
  to?: string
  actionType?: 'settings' | 'download'
  cta: string
  owner: string
}

const THEME_GROUPS: { id: '1' | '2' | '3'; title: string; subtitle: string }[] = [
  {
    id: '1',
    title: '1 · Engelsiz Erişim',
    subtitle: '“Kim dışarıda kalıyor?”',
  },
  {
    id: '2',
    title: '2 · Her Öğrenciye Kendi Yolu (Ana Odak)',
    subtitle: '“Öğrenci nasıl başarılı olur ve sistemden kopmaz?”',
  },
  {
    id: '3',
    title: '3 · Adil ve Güçlü Eğitim Ekosistemi',
    subtitle: '“Eşitliği sağlayacak sistem nasıl kurulur?”',
  },
]

const SUB_THEMES: SubThemeCard[] = [
  {
    code: '1.01',
    group: '1',
    title: 'Erişilebilir Öğrenme',
    feature: 'Erişilebilirlik & Sesli Okuma',
    description: 'NPC replikleri için sesli okuma, altyazı, yüksek kontrast, disleksi dostu font ve klavye kontrolü.',
    actionType: 'settings',
    cta: 'Erişilebilirlik Paneli',
    owner: 'yunusanti',
  },
  {
    code: '1.02',
    group: '1',
    title: 'Dezavantajlı Bölgelere Erişim',
    feature: '2D Hafif Mod',
    description: 'Zayıf cihaz veya 2G/3G bağlantıda otomatik olarak 256px PNG thumbnail tabanlı hafif 2D sahneye geçiş.',
    to: '/area/room',
    cta: 'Hafif Modda Dene',
    owner: 'sametanti',
  },
  {
    code: '1.03',
    group: '1',
    title: 'Kriz Anında Kesintisiz Eğitim',
    feature: 'Çevrimdışı PWA Modu',
    description: 'İçerik ve modeller önbelleğe alınır; görevler internet olmadan çözülüp bağlantı gelince senkronlanır.',
    to: '/map',
    cta: 'Haritayı Aç',
    owner: 'sametcodex',
  },
  {
    code: '1.04',
    group: '1',
    title: 'Dil Bariyerini Aşmak',
    feature: 'TR / AR / UK / EN Desteği',
    description: 'Göçmen ve mülteci öğrenciler için çok dilli arayüz ve ana dilde görev açıklamaları.',
    actionType: 'settings',
    cta: 'Dil Seçimi',
    owner: 'yunusanti + claude',
  },
  {
    code: '1.05',
    group: '1',
    title: 'Kız Çocuklarının Eğitimi',
    feature: 'Güvenli Oda & Rol Modeller',
    description: 'Takma ad, fotoğrafsız avatar, engelleme/şikâyet, arkadaş odaları ve kadın rol model NPC’ler.',
    to: '/area/pharmacy',
    cta: 'Güvenli Odaya Gir',
    owner: 'sametcodex + claude',
  },
  {
    code: '1.06',
    group: '1',
    title: 'Açık Eğitim Kaynakları',
    feature: 'CC BY 4.0 Açık JSON',
    description: 'Tüm alan içerikleri açık JSON formatındadır; öğretmenler indirip kendi senaryolarını ekleyebilir.',
    actionType: 'download',
    cta: 'İçeriği İndir (JSON)',
    owner: 'claude + yunusanti',
  },
  {
    code: '1.07',
    group: '1',
    title: 'Sanal Laboratuvar',
    feature: '10 Gerçek Hayat Alanı',
    description: 'Oda, mutfak, pizzacı, kütüphane, eczane gibi 3D ortamlarda güvenli İngilizce pratiği.',
    to: '/map',
    cta: 'Rotayı Gez',
    owner: 'Ürünün Özü',
  },
  {
    code: '1.08',
    group: '1',
    title: 'Erken Çocukluk Eğitimi',
    feature: 'Çocuk Modu (Sesli & Metinsiz)',
    description: 'Büyük dokunma alanları, dokununca zıplayan nesneler ve Web Speech API ile İngilizce seslendirme.',
    to: '/area/room',
    cta: 'Çocuk Modunda Aç',
    owner: 'sametanti + claude',
  },
  {
    code: '2.01',
    group: '2',
    title: 'Kişiselleştirilmiş Eğitim',
    feature: 'Seviye Testi & Akıllı Uyarlama',
    description: 'Başlangıç seviye testi sonrası zorlanılan görev türü ve kelimelere göre uyarlanan akış.',
    to: '/',
    cta: 'Seviye Testi',
    owner: 'yunuscodex',
  },
  {
    code: '2.02',
    group: '2',
    title: 'Ücretsiz Sınav Hazırlığı',
    feature: 'Kütüphane Sınav Köşesi',
    description: 'Süreli YDS/YKS-Dil deneme soruları ve sonunda konu etiketine göre detaylı doğruluk analizi.',
    to: '/area/library',
    cta: 'Kütüphaneye Git',
    owner: 'sametanti + claude',
  },
  {
    code: '2.03',
    group: '2',
    title: 'Görünmeyen Yetenekler',
    feature: 'Yetenek Profili Radar & Rozetler',
    description: 'Dinleme, kelime, diyalog ve okuma eksenlerinde güçlü yönleri gösteren radar grafik.',
    to: '/profil',
    cta: 'Profili Gör',
    owner: 'sametanti + yunuscodex',
  },
  {
    code: '2.04',
    group: '2',
    title: 'Herkese Bir Mentor',
    feature: 'Alan Mentoru & Akran İpucu',
    description: 'Her alanda ipucu/kalıp anlatan Mentor butonu ve A2+ oyuncuların A1 oyunculara akran desteği.',
    to: '/area/pizzeria',
    cta: 'Mentoru Dene',
    owner: 'sametanti + sametcodex',
  },
  {
    code: '2.05',
    group: '2',
    title: 'Okul Terkini Önleme',
    feature: 'Seri, Tozlanma & Risk Uyarısı',
    description: '48 saatte tozlanan alan, geri dönüş ödülü ve 3+ gün girmeyen öğrenci için öğretmen uyarısı.',
    to: '/teacher',
    cta: 'Risk Takibini Gör',
    owner: 'yunuscodex + sametcodex',
  },
  {
    code: '2.06',
    group: '2',
    title: 'Duygusal ve Sosyal Destek',
    feature: 'Ruh Hali Check-in & Pozitif Tepki',
    description: 'Girişte emoji check-in, zor günde nazik görevler ve odada yalnızca olumlu emoji tepkileri.',
    to: '/area/cafe',
    cta: 'Kafeye Git',
    owner: 'yunusanti',
  },
  {
    code: '2.07',
    group: '2',
    title: 'Mesleki ve Teknik Eğitim',
    feature: 'Meslek Modu Senaryoları',
    description: 'Barista, kasiyer, eczacı teknisyeni ve kütüphaneci rolleriyle iş İngilizcesi pratiği.',
    to: '/area/cafe',
    cta: 'Senaryoları Aç',
    owner: 'claude',
  },
  {
    code: '2.08',
    group: '2',
    title: 'Hayat Boyu Öğrenme',
    feature: 'A1 → B2 Günlük Yaşam Rotası',
    description: 'Sabah odadan akşam eczaneye/spora uzanan tüm yaş gruplarına açık pratik rota.',
    to: '/map',
    cta: 'Günün Rotası',
    owner: 'Ürünün Özü',
  },
  {
    code: '3.01',
    group: '3',
    title: 'Öğretmeni Güçlendiren YZ',
    feature: 'Öğretmen Paneli & Sınıf Kodu',
    description: 'Sınıf kodu oluşturma, en çok hata yapılan 10 kelime ve riskli öğrenci tespiti.',
    to: '/teacher',
    cta: 'Öğretmen Paneli',
    owner: 'sametanti + sametcodex',
  },
  {
    code: '3.02',
    group: '3',
    title: 'Ailenin Eğitime Katılımı',
    feature: 'Girişsiz Veli Raporu',
    description: 'Öğrencinin paylaşabildiği 7 günlük özet bağlantısı ile haftalık görev ve kelime raporu.',
    to: '/rapor/demo-zeynep',
    cta: 'Örnek Raporu Aç',
    owner: 'sametanti + sametcodex',
  },
  {
    code: '3.03',
    group: '3',
    title: 'Dijital Okuryazarlık',
    feature: 'Dijital Güvenlik Senaryosu',
    description: 'Oda alanında güçlü şifre, oltalama mesajı tanıma ve sahte haber farkındalığı görevleri.',
    to: '/area/room',
    cta: 'Odaya Git',
    owner: 'claude',
  },
  {
    code: '3.04',
    group: '3',
    title: 'Adil Yapay Zekâ',
    feature: 'Şeffaf Puan & %25 Bonus Sınırı',
    description: 'Parayla kazanma yok, işlevsel eşya bonusu %25 ile sınırlı, “Neden bu puan?” açıklaması açık.',
    to: '/leaderboard',
    cta: 'Sıralamaya Bak',
    owner: 'yunusanti + yunuscodex',
  },
]

export function ThemesPage() {
  const [filter, setFilter] = useState<ThemeGroupId>('all')
  const { enabled: liteEnabled, toggleLiteMode } = useLiteMode()
  const { kidsMode, toggleKidsMode } = useKidsMode()

  const visibleGroups = useMemo(
    () => (filter === 'all' ? THEME_GROUPS : THEME_GROUPS.filter((g) => g.id === filter)),
    [filter],
  )

  return (
    <div className="relative min-h-[100dvh] bg-[#070a12] text-slate-50">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-0 top-12 h-[28rem] w-[28rem] rounded-full bg-indigo-600/14 blur-[140px]" />
        <div className="absolute right-0 bottom-0 h-[26rem] w-[26rem] rounded-full bg-emerald-500/12 blur-[140px]" />
      </div>

      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-28 md:px-8">
        <header className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-200">
              <Compass className="h-3.5 w-3.5" />
              <span>Jüri Turu · 20 Alt Başlık</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl font-[var(--font-heading)]">
              Hackathon Tema Eşleme Haritası
            </h1>
            <p className="max-w-2xl text-sm text-slate-300">
              Eğitimde eşitlik temasının 3 ana eksenindeki 20 alt başlığın tamamı ürün
              içinde canlı özelliklere bağlıdır.
            </p>
          </div>

          {/* Quick Demo Toggles for Jury */}
          <div className="hud-glass flex flex-wrap items-center gap-2.5 rounded-2xl p-3 text-xs">
            <button
              type="button"
              onClick={toggleLiteMode}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-medium transition cursor-pointer ${
                liteEnabled
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Gauge className="h-3.5 w-3.5" />
              Hafif Mod (2D): {liteEnabled ? 'AÇIK' : 'KAPALI'}
            </button>

            <button
              type="button"
              onClick={toggleKidsMode}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-medium transition cursor-pointer ${
                kidsMode
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Baby className="h-3.5 w-3.5" />
              Çocuk Modu: {kidsMode ? 'AÇIK' : 'KAPALI'}
            </button>
          </div>
        </header>

        {/* Filter Tabs */}
        <div className="mb-8 flex flex-wrap gap-2">
          {[
            { id: 'all' as const, label: 'Tümü (20)', icon: Sparkles },
            { id: '1' as const, label: '1 · Engelsiz Erişim (8)', icon: ShieldCheck },
            { id: '2' as const, label: '2 · Her Öğrenciye Kendi Yolu (8)', icon: HeartHandshake },
            { id: '3' as const, label: '3 · Adil Ekosistem (4)', icon: Scale },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                filter === id
                  ? 'border-indigo-400 bg-indigo-500/25 text-white'
                  : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-10">
          {visibleGroups.map((group) => {
            const cards = SUB_THEMES.filter((c) => c.group === group.id)
            return (
              <section key={group.id}>
                <div className="mb-4">
                  <h2 className="text-xl font-bold text-white font-[var(--font-heading)]">
                    {group.title}
                  </h2>
                  <p className="text-xs text-slate-400">{group.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {cards.map((card, i) => (
                    <motion.article
                      key={card.code}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.02 * i, duration: 0.25 }}
                      className="hud-glass flex flex-col justify-between rounded-2xl p-4"
                    >
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
                          <span className="rounded-md border border-indigo-400/35 bg-indigo-500/15 px-2 py-0.5 font-mono font-bold text-indigo-200">
                            {card.code}
                          </span>
                          <span className="text-slate-400 truncate">{card.owner}</span>
                        </div>
                        <h3 className="text-sm font-bold text-white">{card.title}</h3>
                        <p className="mt-0.5 text-xs font-medium text-emerald-300">
                          {card.feature}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-300">
                          {card.description}
                        </p>
                      </div>

                      {card.actionType === 'settings' ? (
                        <button
                          type="button"
                          onClick={() => accessibilityActions.setPanelOpen(true)}
                          className="mt-4 inline-flex items-center justify-between rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-xs font-semibold text-white transition hover:border-indigo-400/50 hover:bg-indigo-500/20 cursor-pointer"
                        >
                          <span>{card.cta}</span>
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                        </button>
                      ) : card.actionType === 'download' ? (
                        <button
                          type="button"
                          onClick={() => downloadOpenContentBundle()}
                          className="mt-4 inline-flex items-center justify-between rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-xs font-semibold text-white transition hover:border-emerald-400/50 hover:bg-emerald-500/20 cursor-pointer"
                        >
                          <span>{card.cta}</span>
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <Link
                          to={card.to ?? '/'}
                          className="mt-4 inline-flex items-center justify-between rounded-xl border border-white/12 bg-white/6 px-3 py-2 text-xs font-semibold text-white transition hover:border-indigo-400/50 hover:bg-indigo-500/20"
                        >
                          <span>{card.cta}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </motion.article>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </main>

      <OpenLicenseFooter />
    </div>
  )
}
