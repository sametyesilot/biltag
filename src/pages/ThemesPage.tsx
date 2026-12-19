import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useKidsMode } from '@/three/kidsMode'
import { useLiteMode } from '@/three/lite/useLiteMode'
import { DayBackdrop } from '@/ui/DayBackdrop'
import { FloatingNav } from '@/ui/FloatingNav'
import { PageHeader, chip } from '@/ui/PageHeader'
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

const ACTION =
  'inline-flex min-h-11 w-fit shrink-0 cursor-pointer items-center rounded-full bg-white/10 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/20'

export function ThemesPage() {
  const [filter, setFilter] = useState<ThemeGroupId>('all')
  const { enabled: liteEnabled, toggleLiteMode } = useLiteMode()
  const { kidsMode, toggleKidsMode } = useKidsMode()

  const visibleGroups = useMemo(
    () => (filter === 'all' ? THEME_GROUPS : THEME_GROUPS.filter((g) => g.id === filter)),
    [filter],
  )

  return (
    <div className="relative min-h-[100dvh] bg-day text-slate-50">

      <DayBackdrop area="transit" />
      <FloatingNav />

      <main className="relative z-10 mx-auto max-w-[1200px] px-5 pb-28 pt-28 md:px-10 md:pt-36">
        <PageHeader
          title="20 alt başlık, 20 çalışan özellik"
          lead="Eğitimde eşitlik temasının üç eksenindeki her alt başlık, uygulamada açıp deneyebileceğin bir özelliğe bağlı."
        >
          <button type="button" aria-pressed={liteEnabled} onClick={toggleLiteMode} className={chip(liteEnabled)}>
            Hafif mod: {liteEnabled ? 'açık' : 'kapalı'}
          </button>
          <button type="button" aria-pressed={kidsMode} onClick={toggleKidsMode} className={chip(kidsMode)}>
            Çocuk modu: {kidsMode ? 'açık' : 'kapalı'}
          </button>
        </PageHeader>

        <div className="-mx-5 mb-14 flex gap-1 overflow-x-auto px-5 md:mx-0 md:px-0">
          {[
            { id: 'all' as const, label: 'Tümü' },
            { id: '1' as const, label: 'Engelsiz Erişim' },
            { id: '2' as const, label: 'Her Öğrenciye Kendi Yolu' },
            { id: '3' as const, label: 'Adil Ekosistem' },
          ].map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={chip(filter === id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-20">
          {visibleGroups.map((group) => (
            <section key={group.id} className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <div className="lg:sticky lg:top-28">
                  <h2 className="text-3xl font-semibold leading-tight tracking-tight">{group.title}</h2>
                  <p className="mt-3 text-base text-white/65">{group.subtitle}</p>
                </div>
              </div>
              <ul className="border-t border-white/10 lg:col-span-8">
                {SUB_THEMES.filter((c) => c.group === group.id).map((card) => (
                  <li
                    key={card.code}
                    className="flex flex-col gap-4 border-b border-white/10 py-6 sm:flex-row sm:items-start sm:justify-between sm:gap-10"
                  >
                    <div>
                      <h3 className="text-xl font-semibold tracking-tight">{card.feature}</h3>
                      <p className="mt-1 text-sm tabular-nums text-white/60">
                        {card.code} {card.title}
                      </p>
                      <p className="mt-2 max-w-[56ch] text-base text-white/75">{card.description}</p>
                    </div>
                    {card.actionType === 'settings' ? (
                      <button
                        type="button"
                        onClick={() => accessibilityActions.setPanelOpen(true)}
                        className={ACTION}
                      >
                        {card.cta}
                      </button>
                    ) : card.actionType === 'download' ? (
                      <button type="button" onClick={() => downloadOpenContentBundle()} className={ACTION}>
                        {card.cta}
                      </button>
                    ) : (
                      <Link to={card.to ?? '/'} className={ACTION}>
                        {card.cta}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>

      <OpenLicenseFooter />
    </div>
  )
}
