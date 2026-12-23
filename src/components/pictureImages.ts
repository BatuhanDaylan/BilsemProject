import type { ImageSourcePropType } from 'react-native';

/**
 * `pictures.ts`'te `image: true` olan anahtarların çizim dosyaları (assets/pictures/<anahtar>.png).
 * require() statik olmalı: her yeni çizim için buraya bir satır ekle (pictures.test.ts iki listenin uyumunu denetler).
 */
export const PICTURE_IMAGES: Record<string, ImageSourcePropType> = {
  ahir: require('../../assets/pictures/ahir.jpg'),
  boyamak: require('../../assets/pictures/boyamak.jpg'),
  dikmek: require('../../assets/pictures/dikmek.jpg'),
  erkek1: require('../../assets/pictures/erkek1.jpg'),
  erkek2: require('../../assets/pictures/erkek2.jpg'),
  erkek3: require('../../assets/pictures/erkek3.jpg'),
  erkek4: require('../../assets/pictures/erkek4.jpg'),
  erkek5: require('../../assets/pictures/erkek5.jpg'),
  firin: require('../../assets/pictures/firin.jpg'),
  flut: require('../../assets/pictures/flut.jpg'),
  kanat: require('../../assets/pictures/kanat.jpg'),
  kesmek: require('../../assets/pictures/kesmek.jpg'),
  kiz1: require('../../assets/pictures/kiz1.jpg'),
  kiz2: require('../../assets/pictures/kiz2.jpg'),
  kiz3: require('../../assets/pictures/kiz3.jpg'),
  kiz4: require('../../assets/pictures/kiz4.jpg'),
  kiz5: require('../../assets/pictures/kiz5.jpg'),
  kumes: require('../../assets/pictures/kumes.jpg'),
  kurk: require('../../assets/pictures/kurk.jpg'),
  magara: require('../../assets/pictures/magara.jpg'),
  market: require('../../assets/pictures/market.jpg'),
  olcmek: require('../../assets/pictures/olcmek.jpg'),
  park: require('../../assets/pictures/park.jpg'),
  pul: require('../../assets/pictures/pul.jpg'),
  silmek: require('../../assets/pictures/silmek.jpg'),
  supurmek: require('../../assets/pictures/supurmek.jpg'),
  yazmak: require('../../assets/pictures/yazmak.jpg'),
  yikamak: require('../../assets/pictures/yikamak.jpg'),
};
