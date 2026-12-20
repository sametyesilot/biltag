/** Turkish names of the places in the rooms (content/areas/*.json → slots[].id). */
const NAMES: Record<string, string> = {
  'bakery-table': 'Fırın masası', 'bed-spot': 'Yatak yeri', 'bench-spot': 'Bank yeri', 'board-wall': 'Tahta duvarı',
  'bookshelf-corner': 'Kitaplık köşesi', ceiling: 'Tavan', 'ceiling-hanger': 'Tavan askısı', 'ceiling-hook': 'Tavan kancası',
  'ceiling-light': 'Tavan lambası', 'ceiling-mount': 'Tavan', chair: 'Sandalye yeri', 'counter-back': 'Tezgâhın arkası',
  'counter-center': 'Tezgâhın ortası', 'counter-left': 'Tezgâhın solu', 'counter-right': 'Tezgâhın sağı', 'counter-side': 'Tezgâhın yanı',
  'curb-left': 'Kaldırımın solu', 'curb-right': 'Kaldırımın sağı', 'dash-center': 'Torpidonun ortası', 'dash-left': 'Torpidonun solu',
  'desk-center': 'Masanın ortası', 'desk-front': 'Masanın önü', 'desk-left': 'Masanın solu', 'desk-right': 'Masanın sağı',
  'desk-top': 'Masanın üstü', 'dining-table': 'Yemek masası', 'display-floor': 'Sergi alanı', 'floor-center': 'Yerin ortası',
  'floor-left': 'Yerin solu', 'floor-mat': 'Minder alanı', 'floor-right': 'Yerin sağı', 'freezer-corner': 'Dondurucu köşesi',
  'fridge-corner': 'Buzdolabı köşesi', 'island-top': 'Orta tezgâh', 'kiosk-spot': 'Büfe yeri', 'lamp-post': 'Sokak lambası',
  'locker-wall': 'Dolap duvarı', 'machine-spot': 'Otomat yeri', mirror: 'Dikiz aynası', overhead: 'Üst tabela',
  'passenger-seat': 'Yolcu koltuğu', 'planter-spot': 'Saksı yeri', 'rack-floor': 'Ağırlık alanı', 'recovery-corner': 'Dinlenme köşesi',
  roadside: 'Yol kenarı', roof: 'Arabanın tavanı', 'seat-front': 'Öndeki koltuk', 'seat-side': 'Yandaki koltuk', 'seat-spot': 'Koltuk yeri',
  shelf: 'Raf', 'shelf-center': 'Orta raf', 'shelf-left': 'Sol raf', 'shelf-right': 'Sağ raf', 'shelf-wall': 'Duvar rafı',
  'shelter-back': 'Durağın arkası', 'sign-pole': 'Tabela direği', 'stove-top': 'Ocağın üstü', 'student-desk': 'Öğrenci sırası',
  'table-center': 'Masanın ortası', 'table-cloth': 'Masa örtüsü', 'table-edge-left': 'Masanın sol kenarı', 'table-edge-right': 'Masanın sağ kenarı',
  'table-front': 'Masanın önü', 'table-left': 'Masanın solu', 'table-right': 'Masanın sağı', 'treadmill-spot': 'Koşu bandı yeri',
  trunk: 'Bagaj', 'wall-back': 'Arka duvar', 'wall-back-left': 'Arka duvarın solu', 'wall-board': 'Duvar panosu', 'wall-hooks': 'Duvar askıları',
  'wall-left': 'Sol duvar', 'wall-mirror': 'Ayna duvarı', 'wall-right': 'Sağ duvar', 'wall-shelf': 'Duvar rafı', 'wall-side': 'Yan duvar',
  'wall-sign': 'Duvar tabelası', 'window-display': 'Vitrin', 'window-ledge': 'Pencere önü', 'window-sill': 'Pencere önü',
}

export const hasSlotName = (id: string) => Object.hasOwn(NAMES, id)
export const slotName = (id: string) => NAMES[id] ?? id.replace(/-/g, ' ')
