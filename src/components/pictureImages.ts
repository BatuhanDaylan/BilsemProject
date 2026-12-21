import type { ImageSourcePropType } from 'react-native';

/**
 * `pictures.ts`'te `image: true` olan anahtarların çizim dosyaları (assets/pictures/<anahtar>.png).
 * require() statik olmalı: her yeni çizim için buraya bir satır ekle (pictures.test.ts iki listenin uyumunu denetler).
 */
export const PICTURE_IMAGES: Record<string, ImageSourcePropType> = {
  ahir: require('../../assets/pictures/ahir.jpg'),
  boyamak: require('../../assets/pictures/boyamak.jpg'),
  dikmek: require('../../assets/pictures/dikmek.jpg'),
  firin: require('../../assets/pictures/firin.jpg'),
  flut: require('../../assets/pictures/flut.jpg'),
  kanat: require('../../assets/pictures/kanat.jpg'),
  kesmek: require('../../assets/pictures/kesmek.jpg'),
  kumes: require('../../assets/pictures/kumes.jpg'),
  kurk: require('../../assets/pictures/kurk.jpg'),
  magara: require('../../assets/pictures/magara.jpg'),
  olcmek: require('../../assets/pictures/olcmek.jpg'),
  pul: require('../../assets/pictures/pul.jpg'),
  silmek: require('../../assets/pictures/silmek.jpg'),
  supurmek: require('../../assets/pictures/supurmek.jpg'),
  yazmak: require('../../assets/pictures/yazmak.jpg'),
  yikamak: require('../../assets/pictures/yikamak.jpg'),
};
