import type { JigsawEdges, JigsawTabs, PictureCrop, VectorPicture, VectorShape } from '../types';

/**
 * 100×100 alanda temel vektör şekillerden (dikdörtgen, daire, elips, üçgen, çokgen) oluşan
 * 16 tanınır resim kitaplığı. Her resim dört çeyrekte de ayırt edici içerik taşır ve
 * gölge modunda tek koyu renkte belirgin, birbirinden farklı silüet verir.
 */
export const VECTOR_PICTURES: readonly VectorPicture[] = [
  // 1. Ev: çatı, baca, pencere, kapı, yan ağaç ve çit
  {
    id: 'house',
    label: 'Ev',
    bg: '#E8F4FD',
    shapes: [
      // Yan çam ağacı (sağ tarafı doldurur)
      { kind: 'rect', x: 78, y: 66, w: 7, h: 24, fill: '#8D5524' },
      { kind: 'polygon', points: [[66, 68], [81.5, 36], [96, 68]], fill: '#1E8E3E' },
      // Baca (sol üst çeyrek)
      { kind: 'rect', x: 20, y: 12, w: 10, h: 26, rx: 1, fill: '#B83A2E' },
      // Ana gövde
      { kind: 'rect', x: 14, y: 44, w: 54, h: 46, rx: 2, fill: '#F6C445' },
      // Çatı
      { kind: 'polygon', points: [[6, 46], [41, 12], [76, 46]], fill: '#D93829' },
      // Kapı
      { kind: 'rect', x: 34, y: 62, w: 14, h: 28, rx: 2, fill: '#8D5524' },
      { kind: 'circle', cx: 45, cy: 76, r: 1.8, fill: '#FACC15' },
      // Pencereler
      { kind: 'rect', x: 19, y: 53, w: 11, h: 12, rx: 1.5, fill: '#38BDF8' },
      { kind: 'rect', x: 52, y: 53, w: 11, h: 12, rx: 1.5, fill: '#38BDF8' },
      // Çatı penceresi
      { kind: 'circle', cx: 41, cy: 33, r: 5, fill: '#38BDF8' },
      // Sol çit
      { kind: 'rect', x: 6, y: 74, w: 9, h: 16, rx: 1, fill: '#C68642' },
    ],
  },

  // 2. Ağaç: geniş yaprak tacı, elmalar, kalın gövde, kökler ve çimen
  {
    id: 'tree',
    label: 'Ağaç',
    bg: '#ECFDF5',
    shapes: [
      // Gövde ve kök çıkıntıları
      { kind: 'rect', x: 42, y: 54, w: 16, h: 38, rx: 2, fill: '#8D5524' },
      { kind: 'polygon', points: [[30, 92], [44, 78], [56, 78], [70, 92]], fill: '#7A4419' },
      // Yan çalılar (alt çeyrekleri doldurur)
      { kind: 'circle', cx: 24, cy: 84, r: 10, fill: '#2BB673' },
      { kind: 'circle', cx: 76, cy: 84, r: 10, fill: '#2BB673' },
      // Geniş yaprak tacı
      { kind: 'circle', cx: 50, cy: 32, r: 22, fill: '#009E73' },
      { kind: 'circle', cx: 28, cy: 44, r: 19, fill: '#187A4F' },
      { kind: 'circle', cx: 72, cy: 44, r: 19, fill: '#187A4F' },
      { kind: 'circle', cx: 50, cy: 48, r: 18, fill: '#2BB673' },
      // Kırmızı elmalar
      { kind: 'circle', cx: 34, cy: 36, r: 4.5, fill: '#D93829' },
      { kind: 'circle', cx: 63, cy: 32, r: 4.5, fill: '#D93829' },
      { kind: 'circle', cx: 50, cy: 48, r: 4.5, fill: '#D93829' },
      { kind: 'circle', cx: 70, cy: 50, r: 4.2, fill: '#F29F05' },
      { kind: 'circle', cx: 24, cy: 50, r: 4.2, fill: '#F29F05' },
    ],
  },

  // 3. Yelkenli tekne: iki yelken, bayrak, kırmızı gövde ve dalga tabanı
  {
    id: 'boat',
    label: 'Tekne',
    bg: '#E0F5F6',
    shapes: [
      // Direk
      { kind: 'rect', x: 47, y: 12, w: 5, h: 56, fill: '#8D5524' },
      // Tepe bayrağı
      { kind: 'polygon', points: [[52, 12], [72, 18], [52, 24]], fill: '#D93829' },
      // Büyük sağ yelken
      { kind: 'polygon', points: [[54, 24], [88, 62], [54, 62]], fill: '#F29F05' },
      // Sol yelken
      { kind: 'polygon', points: [[45, 22], [14, 62], [45, 62]], fill: '#FFFFFF' },
      { kind: 'polygon', points: [[45, 36], [24, 62], [45, 62]], fill: '#38BDF8' },
      // Tekne gövdesi
      { kind: 'polygon', points: [[8, 66], [92, 66], [78, 88], [22, 88]], fill: '#D93829' },
      // Gövde şeridi ve lumbozlar
      { kind: 'rect', x: 18, y: 71, w: 64, h: 5, fill: '#FACC15' },
      { kind: 'circle', cx: 34, cy: 81, r: 3.5, fill: '#E0F5F6' },
      { kind: 'circle', cx: 50, cy: 81, r: 3.5, fill: '#E0F5F6' },
      { kind: 'circle', cx: 66, cy: 81, r: 3.5, fill: '#E0F5F6' },
    ],
  },

  // 4. Roket: sivri burun, gövde, pencere, kanatlar ve alev
  {
    id: 'rocket',
    label: 'Roket',
    bg: '#ECE6FF',
    shapes: [
      // Sol ve sağ geniş kanatlar
      { kind: 'polygon', points: [[32, 54], [10, 82], [32, 76]], fill: '#D93829' },
      { kind: 'polygon', points: [[68, 54], [90, 82], [68, 76]], fill: '#D93829' },
      // Alt alev
      { kind: 'polygon', points: [[38, 76], [50, 96], [62, 76]], fill: '#F29F05' },
      { kind: 'polygon', points: [[43, 76], [50, 89], [57, 76]], fill: '#FACC15' },
      // Gövde
      { kind: 'rect', x: 32, y: 28, w: 36, h: 48, rx: 6, fill: '#FFFFFF' },
      // Sivri burun
      { kind: 'polygon', points: [[32, 30], [50, 6], [68, 30]], fill: '#D93829' },
      // Renkli kuşak
      { kind: 'rect', x: 32, y: 62, w: 36, h: 8, fill: '#1B75BC' },
      // Yuvarlak pencere
      { kind: 'circle', cx: 50, cy: 44, r: 10, fill: '#1B75BC' },
      { kind: 'circle', cx: 50, cy: 44, r: 6.5, fill: '#7DD3FC' },
      // Yan itici podlar (üst çeyrekleri zenginleştirir)
      { kind: 'rect', x: 20, y: 38, w: 9, h: 20, rx: 4, fill: '#6A4BE0' },
      { kind: 'rect', x: 71, y: 38, w: 9, h: 20, rx: 4, fill: '#6A4BE0' },
    ],
  },

  // 5. Balık: oval gövde, büyük kuyruk, sırt/karın yüzgeçleri ve çizgiler
  {
    id: 'fish',
    label: 'Balık',
    bg: '#E0F2FE',
    shapes: [
      // Kuyruk yüzgeci (sağ)
      { kind: 'polygon', points: [[68, 50], [95, 22], [90, 50], [95, 78]], fill: '#F29F05' },
      // Üst sırt yüzgeci
      { kind: 'polygon', points: [[28, 32], [46, 12], [64, 30]], fill: '#D93829' },
      // Alt yüzgeç
      { kind: 'polygon', points: [[34, 70], [50, 88], [62, 68]], fill: '#D93829' },
      // Gövde
      { kind: 'ellipse', cx: 42, cy: 50, rx: 32, ry: 22, fill: '#1B75BC' },
      // Gövde şeritleri
      { kind: 'rect', x: 36, y: 31, w: 7, h: 38, rx: 3, fill: '#FACC15' },
      { kind: 'rect', x: 50, y: 33, w: 7, h: 34, rx: 3, fill: '#FACC15' },
      // Solungaç / yan yüzgeç
      { kind: 'polygon', points: [[28, 54], [42, 48], [38, 62]], fill: '#F29F05' },
      // Göz
      { kind: 'circle', cx: 24, cy: 44, r: 5.5, fill: '#FFFFFF' },
      { kind: 'circle', cx: 23, cy: 44, r: 2.8, fill: '#1F1A33' },
      // Ağız / dudak
      { kind: 'circle', cx: 12, cy: 54, r: 3.5, fill: '#FF6B8B' },
    ],
  },

  // 6. Araba: gövde, tavan kabini, pencereler, farlar ve iki büyük tekerlek
  {
    id: 'car',
    label: 'Araba',
    bg: '#FFF1D9',
    shapes: [
      // Üst kabin
      { kind: 'polygon', points: [[22, 48], [32, 24], [66, 24], [78, 48]], fill: '#D93829' },
      // Tavan bagajı (üst çeyrekleri ayırt edici kılar)
      { kind: 'rect', x: 36, y: 16, w: 26, h: 7, rx: 3, fill: '#F29F05' },
      // Alt gövde
      { kind: 'rect', x: 8, y: 46, w: 84, h: 28, rx: 8, fill: '#D93829' },
      // Camlar
      { kind: 'polygon', points: [[27, 46], [35, 29], [48, 29], [48, 46]], fill: '#BAE6FD' },
      { kind: 'polygon', points: [[52, 46], [52, 29], [64, 29], [73, 46]], fill: '#BAE6FD' },
      // Yan şerit
      { kind: 'rect', x: 10, y: 56, w: 80, h: 5, fill: '#FACC15' },
      // Ön ve arka farlar
      { kind: 'rect', x: 84, y: 50, w: 7, h: 8, rx: 2, fill: '#FACC15' },
      { kind: 'rect', x: 9, y: 50, w: 6, h: 8, rx: 2, fill: '#FF6B8B' },
      // Tekerlekler
      { kind: 'circle', cx: 28, cy: 74, r: 14, fill: '#1F1A33' },
      { kind: 'circle', cx: 28, cy: 74, r: 6.5, fill: '#CBD5E1' },
      { kind: 'circle', cx: 72, cy: 74, r: 14, fill: '#1F1A33' },
      { kind: 'circle', cx: 72, cy: 74, r: 6.5, fill: '#CBD5E1' },
    ],
  },

  // 7. Kardan adam: iki büyük kartopu, şapka, atkı, havuç burun ve dallar
  {
    id: 'snowman',
    label: 'Kardan adam',
    bg: '#E0F2FE',
    shapes: [
      // Dal kollar (dışa doğru açılır)
      { kind: 'rect', x: 10, y: 44, w: 26, h: 5, rx: 2, fill: '#8D5524', rotate: -22 },
      { kind: 'rect', x: 64, y: 44, w: 26, h: 5, rx: 2, fill: '#8D5524', rotate: 22 },
      // Alt ve orta kartopu
      { kind: 'circle', cx: 50, cy: 72, r: 22, fill: '#FFFFFF' },
      { kind: 'circle', cx: 50, cy: 40, r: 16, fill: '#FFFFFF' },
      // Silindir şapka
      { kind: 'rect', x: 30, y: 21, w: 40, h: 5, rx: 2, fill: '#1F1A33' },
      { kind: 'rect', x: 37, y: 6, w: 26, h: 17, rx: 2, fill: '#1F1A33' },
      { kind: 'rect', x: 37, y: 17, w: 26, h: 4, fill: '#D93829' },
      // Atkı
      { kind: 'rect', x: 34, y: 50, w: 32, h: 7, rx: 3, fill: '#D93829' },
      { kind: 'rect', x: 56, y: 54, w: 8, h: 16, rx: 3, fill: '#D93829' },
      // Yüz: gözler ve havuç burun
      { kind: 'circle', cx: 44, cy: 36, r: 2.5, fill: '#1F1A33' },
      { kind: 'circle', cx: 56, cy: 36, r: 2.5, fill: '#1F1A33' },
      { kind: 'polygon', points: [[50, 39], [66, 42], [50, 45]], fill: '#F29F05' },
      // Düğmeler
      { kind: 'circle', cx: 50, cy: 66, r: 3, fill: '#1B75BC' },
      { kind: 'circle', cx: 50, cy: 76, r: 3, fill: '#1B75BC' },
      { kind: 'circle', cx: 50, cy: 86, r: 3, fill: '#1B75BC' },
    ],
  },

  // 8. Çiçek: 6 taç yapraklı büyük baş, yeşil sap, yapraklar ve saksı
  {
    id: 'flower',
    label: 'Çiçek',
    bg: '#FFF8EC',
    shapes: [
      // Sap
      { kind: 'rect', x: 46, y: 42, w: 8, h: 36, fill: '#009E73' },
      // İki büyük yaprak
      { kind: 'ellipse', cx: 30, cy: 62, rx: 14, ry: 7, fill: '#2BB673', rotate: -25 },
      { kind: 'ellipse', cx: 70, cy: 62, rx: 14, ry: 7, fill: '#2BB673', rotate: 25 },
      // Saksı
      { kind: 'rect', x: 30, y: 72, w: 40, h: 7, rx: 2, fill: '#D97706' },
      { kind: 'polygon', points: [[34, 79], [66, 79], [61, 94], [39, 94]], fill: '#B45309' },
      // 6 taç yaprak
      { kind: 'circle', cx: 50, cy: 16, r: 12, fill: '#FF6B8B' },
      { kind: 'circle', cx: 67, cy: 25, r: 12, fill: '#FF6B8B' },
      { kind: 'circle', cx: 67, cy: 43, r: 12, fill: '#FF6B8B' },
      { kind: 'circle', cx: 50, cy: 52, r: 12, fill: '#FF6B8B' },
      { kind: 'circle', cx: 33, cy: 43, r: 12, fill: '#FF6B8B' },
      { kind: 'circle', cx: 33, cy: 25, r: 12, fill: '#FF6B8B' },
      // Sarı orta
      { kind: 'circle', cx: 50, cy: 34, r: 11, fill: '#FACC15' },
    ],
  },

  // 9. Kale: üç kule, sivri çatılar, bayraklar, surlar ve kemerli kapı
  {
    id: 'castle',
    label: 'Kale',
    bg: '#ECE6FF',
    shapes: [
      // Orta yüksek kule
      { kind: 'rect', x: 38, y: 26, w: 24, h: 64, fill: '#94A3B8' },
      { kind: 'polygon', points: [[35, 26], [50, 8], [65, 26]], fill: '#6A4BE0' },
      // Sol ve sağ yan kuleler
      { kind: 'rect', x: 12, y: 38, w: 22, h: 52, fill: '#CBD5E1' },
      { kind: 'polygon', points: [[9, 38], [23, 20], [37, 38]], fill: '#D93829' },
      { kind: 'rect', x: 66, y: 38, w: 22, h: 52, fill: '#CBD5E1' },
      { kind: 'polygon', points: [[63, 38], [77, 20], [91, 38]], fill: '#D93829' },
      // Bayraklar
      { kind: 'polygon', points: [[50, 8], [64, 12], [50, 16]], fill: '#FACC15' },
      // Ana duvar gövdesi
      { kind: 'rect', x: 24, y: 50, w: 52, h: 40, fill: '#E2E8F0' },
      // Kemerli kapı
      { kind: 'rect', x: 40, y: 66, w: 20, h: 24, rx: 10, fill: '#8D5524' },
      { kind: 'rect', x: 40, y: 78, w: 20, h: 12, fill: '#8D5524' },
      // Kule pencereleri
      { kind: 'rect', x: 19, y: 48, w: 8, h: 12, rx: 4, fill: '#1F1A33' },
      { kind: 'rect', x: 73, y: 48, w: 8, h: 12, rx: 4, fill: '#1F1A33' },
      { kind: 'rect', x: 46, y: 34, w: 8, h: 12, rx: 4, fill: '#1F1A33' },
    ],
  },

  // 10. Tren: lokomotif kazanı, baca, duman, sürücü kabini ve 3 tekerlek
  {
    id: 'train',
    label: 'Tren',
    bg: '#E8F4FD',
    shapes: [
      // Duman bulutları (sol üst)
      { kind: 'circle', cx: 24, cy: 18, r: 8, fill: '#CBD5E1' },
      { kind: 'circle', cx: 36, cy: 14, r: 6.5, fill: '#E2E8F0' },
      // Baca
      { kind: 'rect', x: 18, y: 26, w: 12, h: 22, rx: 2, fill: '#1F1A33' },
      { kind: 'rect', x: 15, y: 24, w: 18, h: 6, rx: 2, fill: '#D93829' },
      // Ön tampon üçgeni
      { kind: 'polygon', points: [[6, 74], [16, 62], [16, 74]], fill: '#F29F05' },
      // Kazan gövdesi
      { kind: 'rect', x: 16, y: 44, w: 46, h: 30, rx: 4, fill: '#1B75BC' },
      // Sürücü kabini (sağ)
      { kind: 'rect', x: 56, y: 26, w: 32, h: 48, rx: 3, fill: '#D93829' },
      { kind: 'rect', x: 52, y: 22, w: 40, h: 7, rx: 3, fill: '#F29F05' },
      // Kabin penceresi
      { kind: 'rect', x: 63, y: 34, w: 18, h: 16, rx: 2, fill: '#BAE6FD' },
      // Şerit
      { kind: 'rect', x: 16, y: 56, w: 40, h: 5, fill: '#FACC15' },
      // 3 tekerlek
      { kind: 'circle', cx: 26, cy: 78, r: 10, fill: '#1F1A33' },
      { kind: 'circle', cx: 26, cy: 78, r: 4.5, fill: '#FACC15' },
      { kind: 'circle', cx: 50, cy: 78, r: 10, fill: '#1F1A33' },
      { kind: 'circle', cx: 50, cy: 78, r: 4.5, fill: '#FACC15' },
      { kind: 'circle', cx: 74, cy: 76, r: 12, fill: '#1F1A33' },
      { kind: 'circle', cx: 74, cy: 76, r: 5.5, fill: '#FACC15' },
    ],
  },

  // 11. Kelebek: 4 geniş benekli kanat, ince gövde ve antenler
  {
    id: 'butterfly',
    label: 'Kelebek',
    bg: '#FDF2F8',
    shapes: [
      // Üst kanatlar
      { kind: 'ellipse', cx: 28, cy: 36, rx: 22, ry: 18, fill: '#8E3CC8', rotate: -20 },
      { kind: 'ellipse', cx: 72, cy: 36, rx: 22, ry: 18, fill: '#8E3CC8', rotate: 20 },
      // Alt kanatlar
      { kind: 'ellipse', cx: 32, cy: 68, rx: 18, ry: 16, fill: '#FF6B8B', rotate: 20 },
      { kind: 'ellipse', cx: 68, cy: 68, rx: 18, ry: 16, fill: '#FF6B8B', rotate: -20 },
      // Kanat benekleri
      { kind: 'circle', cx: 24, cy: 34, r: 7, fill: '#FACC15' },
      { kind: 'circle', cx: 76, cy: 34, r: 7, fill: '#FACC15' },
      { kind: 'circle', cx: 30, cy: 68, r: 6, fill: '#38BDF8' },
      { kind: 'circle', cx: 70, cy: 68, r: 6, fill: '#38BDF8' },
      // Antenler
      { kind: 'rect', x: 42, y: 12, w: 3, h: 16, fill: '#1F1A33', rotate: -24 },
      { kind: 'rect', x: 55, y: 12, w: 3, h: 16, fill: '#1F1A33', rotate: 24 },
      { kind: 'circle', cx: 39, cy: 12, r: 3.5, fill: '#F29F05' },
      { kind: 'circle', cx: 61, cy: 12, r: 3.5, fill: '#F29F05' },
      // Gövde ve baş
      { kind: 'ellipse', cx: 50, cy: 54, rx: 6, ry: 24, fill: '#1F1A33' },
      { kind: 'circle', cx: 50, cy: 28, r: 7, fill: '#1F1A33' },
    ],
  },

  // 12. Robot: çift antenli baş, geniş gövde, açık kollar ve botlu bacaklar
  {
    id: 'robot',
    label: 'Robot',
    bg: '#E0F5F6',
    shapes: [
      // Antenler
      { kind: 'rect', x: 37, y: 8, w: 4, h: 14, fill: '#F29F05' },
      { kind: 'circle', cx: 39, cy: 8, r: 4, fill: '#D93829' },
      { kind: 'rect', x: 59, y: 8, w: 4, h: 14, fill: '#F29F05' },
      { kind: 'circle', cx: 61, cy: 8, r: 4, fill: '#D93829' },
      // Baş
      { kind: 'rect', x: 32, y: 20, w: 36, h: 22, rx: 5, fill: '#1B75BC' },
      // Gözler ve ağız
      { kind: 'circle', cx: 43, cy: 29, r: 4, fill: '#FACC15' },
      { kind: 'circle', cx: 57, cy: 29, r: 4, fill: '#FACC15' },
      { kind: 'rect', x: 42, y: 36, w: 16, h: 3, rx: 1.5, fill: '#FFFFFF' },
      // Kollar (biri yukarı, biri yana)
      { kind: 'rect', x: 8, y: 46, w: 20, h: 9, rx: 4, fill: '#6A4BE0' },
      { kind: 'rect', x: 72, y: 30, w: 10, h: 26, rx: 4, fill: '#6A4BE0' },
      // Gövde
      { kind: 'rect', x: 28, y: 44, w: 44, h: 30, rx: 5, fill: '#009E73' },
      // Göğüs paneli
      { kind: 'rect', x: 36, y: 51, w: 28, h: 16, rx: 3, fill: '#FFFFFF' },
      { kind: 'circle', cx: 44, cy: 59, r: 3.5, fill: '#D93829' },
      { kind: 'circle', cx: 56, cy: 59, r: 3.5, fill: '#F29F05' },
      // Bacaklar ve botlar
      { kind: 'rect', x: 34, y: 74, w: 10, h: 18, rx: 2, fill: '#1B75BC' },
      { kind: 'rect', x: 56, y: 74, w: 10, h: 18, rx: 2, fill: '#1B75BC' },
      { kind: 'rect', x: 28, y: 86, w: 18, h: 8, rx: 3, fill: '#D93829' },
      { kind: 'rect', x: 54, y: 86, w: 18, h: 8, rx: 3, fill: '#D93829' },
    ],
  },

  // 13. Mantar: geniş benekli kırmızı şapka, kalın krem sap ve küçük yan mantar
  {
    id: 'mushroom',
    label: 'Mantar',
    bg: '#ECFDF5',
    shapes: [
      // Büyük sap
      { kind: 'rect', x: 34, y: 48, w: 28, h: 42, rx: 8, fill: '#FDE68A' },
      // Küçük yan mantar (sağ alt)
      { kind: 'rect', x: 74, y: 72, w: 10, h: 18, rx: 3, fill: '#FDE68A' },
      { kind: 'ellipse', cx: 79, cy: 70, rx: 14, ry: 9, fill: '#F29F05' },
      // Büyük şapka
      { kind: 'ellipse', cx: 48, cy: 42, rx: 40, ry: 28, fill: '#D93829' },
      // Şapka altı kenar
      { kind: 'rect', x: 14, y: 48, w: 68, h: 6, rx: 3, fill: '#B83A2E' },
      // Beyaz benekler
      { kind: 'circle', cx: 30, cy: 36, r: 6.5, fill: '#FFFFFF' },
      { kind: 'circle', cx: 52, cy: 26, r: 7, fill: '#FFFFFF' },
      { kind: 'circle', cx: 70, cy: 38, r: 6, fill: '#FFFFFF' },
      { kind: 'circle', cx: 44, cy: 42, r: 4.5, fill: '#FFFFFF' },
      // Sol alt çimen yaprağı
      { kind: 'polygon', points: [[12, 90], [20, 68], [28, 90]], fill: '#009E73' },
    ],
  },

  // 14. Şemsiye: dört renkli yarım kubbe, kıvrık sap ve yağmur damlaları
  {
    id: 'umbrella',
    label: 'Şemsiye',
    bg: '#E0F2FE',
    shapes: [
      // Tepe ucu, sap ve kıvrık tutacak
      { kind: 'rect', x: 47.5, y: 8, w: 5, h: 82, rx: 2, fill: '#8D5524' },
      { kind: 'rect', x: 34, y: 85, w: 18.5, h: 6, rx: 3, fill: '#8D5524' },
      { kind: 'rect', x: 34, y: 76, w: 6, h: 15, rx: 3, fill: '#8D5524' },
      // Yarım kubbe: dört renkli dilim
      {
        kind: 'polygon',
        points: [[8, 54], [9.4, 44], [13.6, 35], [20.3, 27], [29, 21], [39, 17], [50, 16], [28, 54]],
        fill: '#D93829',
      },
      {
        kind: 'polygon',
        points: [[92, 54], [90.6, 44], [86.4, 35], [79.7, 27], [71, 21], [61, 17], [50, 16], [72, 54]],
        fill: '#1B75BC',
      },
      { kind: 'polygon', points: [[50, 16], [28, 54], [50, 54]], fill: '#FACC15' },
      { kind: 'polygon', points: [[50, 16], [50, 54], [72, 54]], fill: '#009E73' },
      // Yağmur damlaları
      { kind: 'polygon', points: [[76, 62], [82, 76], [70, 76]], fill: '#38BDF8' },
      { kind: 'circle', cx: 76, cy: 77, r: 6.4, fill: '#38BDF8' },
      { kind: 'polygon', points: [[20, 60], [25, 72], [15, 72]], fill: '#38BDF8' },
      { kind: 'circle', cx: 20, cy: 73, r: 5.4, fill: '#38BDF8' },
    ],
  },

  // 15. Yel değirmeni: konik kule ve 4 köşeye uzanan büyük X kanatları
  {
    id: 'windmill',
    label: 'Yel değirmeni',
    bg: '#FFF8EC',
    shapes: [
      // Konik kule
      { kind: 'polygon', points: [[30, 92], [38, 34], [62, 34], [70, 92]], fill: '#F6C445' },
      // Kubbe çatı
      { kind: 'polygon', points: [[36, 36], [50, 18], [64, 36]], fill: '#D93829' },
      // Kapı
      { kind: 'rect', x: 43, y: 72, w: 14, h: 20, rx: 5, fill: '#8D5524' },
      // 4 çapraz büyük kanat (dört çeyreğe uzanır)
      { kind: 'rect', x: 10, y: 38, w: 80, h: 10, rx: 2, fill: '#1B75BC', rotate: 45 },
      { kind: 'rect', x: 10, y: 38, w: 80, h: 10, rx: 2, fill: '#009E73', rotate: -45 },
      // Merkez göbek
      { kind: 'circle', cx: 50, cy: 43, r: 8, fill: '#D93829' },
      { kind: 'circle', cx: 50, cy: 43, r: 3.5, fill: '#FACC15' },
    ],
  },

  // 16. Sıcak hava balonu: büyük çizgili balon, halatlar ve sepet
  {
    id: 'balloon',
    label: 'Sıcak hava balonu',
    bg: '#E8F4FD',
    shapes: [
      // İpler
      { kind: 'rect', x: 38, y: 64, w: 3, h: 16, fill: '#8D5524' },
      { kind: 'rect', x: 59, y: 64, w: 3, h: 16, fill: '#8D5524' },
      // Sepet
      { kind: 'rect', x: 35, y: 76, w: 30, h: 16, rx: 3, fill: '#B45309' },
      { kind: 'rect', x: 33, y: 74, w: 34, h: 4, rx: 1.5, fill: '#D97706' },
      // Balon alt konisi
      { kind: 'polygon', points: [[22, 46], [78, 46], [62, 68], [38, 68]], fill: '#D93829' },
      // Balon ana dairesi
      { kind: 'circle', cx: 50, cy: 36, r: 30, fill: '#D93829' },
      // Renkli dikey şeritler
      { kind: 'ellipse', cx: 50, cy: 36, rx: 18, ry: 29, fill: '#FACC15' },
      { kind: 'ellipse', cx: 50, cy: 36, rx: 8, ry: 29, fill: '#1B75BC' },
      // Yatay kuşak
      { kind: 'rect', x: 20, y: 33, w: 60, h: 7, fill: '#009E73' },
    ],
  },
];

// --- Üreteç tarafı piksel örnekleme ve renk benzerliği yardımcıları ---------

function rotateInv(px: number, py: number, cx: number, cy: number, deg: number): [number, number] {
  const rad = (-deg * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}

function pointInPolygon(px: number, py: number, pts: readonly [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const hit = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

export function pointInVectorShape(px: number, py: number, shape: VectorShape): boolean {
  if (shape.kind === 'circle') {
    const dx = px - shape.cx;
    const dy = py - shape.cy;
    return dx * dx + dy * dy <= shape.r * shape.r;
  }
  if (shape.kind === 'ellipse') {
    const [x, y] = shape.rotate ? rotateInv(px, py, shape.cx, shape.cy, shape.rotate) : [px, py];
    const nx = (x - shape.cx) / shape.rx;
    const ny = (y - shape.cy) / shape.ry;
    return nx * nx + ny * ny <= 1;
  }
  if (shape.kind === 'rect') {
    const cx = shape.x + shape.w / 2;
    const cy = shape.y + shape.h / 2;
    const [x, y] = shape.rotate ? rotateInv(px, py, cx, cy, shape.rotate) : [px, py];
    return x >= shape.x && x <= shape.x + shape.w && y >= shape.y && y <= shape.y + shape.h;
  }
  let x = px;
  let y = py;
  if (shape.rotate) {
    let sx = 0;
    let sy = 0;
    for (const [qx, qy] of shape.points) {
      sx += qx;
      sy += qy;
    }
    [x, y] = rotateInv(px, py, sx / shape.points.length, sy / shape.points.length, shape.rotate);
  }
  return pointInPolygon(x, y, shape.points);
}

/** Verilen (px, py) noktasındaki en üst şeklin rengini döndürür; boşsa '' (gölge modunda '#' veya ''). */
export function samplePicturePixel(pic: VectorPicture, px: number, py: number, shadow = false): string {
  for (let i = pic.shapes.length - 1; i >= 0; i--) {
    if (pointInVectorShape(px, py, pic.shapes[i])) {
      return shadow ? '#' : pic.shapes[i].fill;
    }
  }
  return '';
}

// Kitaplık sabit olduğundan aynı kırpma her soruda yeniden örneklenmez (telefonda gözle görülür gecikme).
const sampleCache = new WeakMap<VectorPicture, Map<string, string[]>>();

/** Kırpma penceresi içinden N×N seyrek piksel örneği alır (sonuç önbellekten gelir, değiştirilmez). */
export function sampleCropGrid(
  pic: VectorPicture,
  crop: PictureCrop,
  gridN = 14,
  shadow = false,
): readonly string[] {
  const key = `${crop.x},${crop.y},${crop.size},${gridN},${shadow}`;
  let byCrop = sampleCache.get(pic);
  if (!byCrop) sampleCache.set(pic, (byCrop = new Map()));
  const known = byCrop.get(key);
  if (known) return known;
  const out: string[] = new Array(gridN * gridN);
  const step = crop.size / gridN;
  let idx = 0;
  for (let r = 0; r < gridN; r++) {
    const py = crop.y + (r + 0.5) * step;
    for (let c = 0; c < gridN; c++) {
      const px = crop.x + (c + 0.5) * step;
      out[idx++] = samplePicturePixel(pic, px, py, shadow);
    }
  }
  byCrop.set(key, out);
  return out;
}

/** İki eşit uzunluklu piksel örneğinin farklılık oranı (0..1). */
export function pixelDiffRatio(a: readonly string[], b: readonly string[]): number {
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
  }
  return a.length === 0 ? 0 : diff / a.length;
}

/** Örneklerin ön plan (boş olmayan) oranı (0..1). */
export function foregroundRatio(samples: readonly string[]): number {
  let fg = 0;
  for (let i = 0; i < samples.length; i++) {
    if (samples[i] !== '') fg++;
  }
  return samples.length === 0 ? 0 : fg / samples.length;
}

/** İki resim arasındaki renk paleti benzerliği (Jaccard, yüksek = benzer renkler). */
export function colorSimilarity(a: VectorPicture, b: VectorPicture): number {
  const sa = new Set(a.shapes.map((s) => s.fill));
  const sb = new Set(b.shapes.map((s) => s.fill));
  let inter = 0;
  for (const c of sa) if (sb.has(c)) inter++;
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** 3×3 yapboz ızgarasında hücre (0..8) için 4 kenar biçimini [üst, sağ, alt, sol] döndürür. */
export function jigsawCellEdges(tabs: JigsawTabs, cell: number): JigsawEdges {
  const r = Math.floor(cell / 3);
  const c = cell % 3;
  const top = r === 0 ? 0 : ((-tabs.h[r - 1][c]) as -1 | 0 | 1);
  const right = c === 2 ? 0 : tabs.v[r][c];
  const bottom = r === 2 ? 0 : tabs.h[r][c];
  const left = c === 0 ? 0 : ((-tabs.v[r][c - 1]) as -1 | 0 | 1);
  return [top, right, bottom, left];
}

/** 3×3 ızgaradaki hücrenin 100×100 resimdeki kırpma penceresi. */
export function grid3CellCrop(cell: number): PictureCrop {
  const r = Math.floor(cell / 3);
  const c = cell % 3;
  const size = 100 / 3;
  return { x: c * size, y: r * size, size };
}
