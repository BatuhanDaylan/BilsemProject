import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import type { ReadyImage } from '@/core/types';

import { C, R, S, T } from '../theme';

/** Hazır soru görselleri Supabase Storage'da herkese açık "hazir-sorular" kovasında (yalnızca okuma). */
const BASE = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hazir-sorular/`;
export const readyImageUrl = (file: string) => BASE + file;

/** Görseli oranını koruyarak maxW × maxH kutusuna sığdırır; diskte önbelleklenir (ikinci açılışta internet gerekmez). */
export function ReadyImageView({ image, maxW, maxH }: { image: ReadyImage; maxW: number; maxH: number }) {
  const k = Math.min(maxW / image.w, maxH / image.h);
  return (
    <Image
      source={{ uri: readyImageUrl(image.file) }}
      style={{ width: Math.round(image.w * k), height: Math.round(image.h * k) }}
      contentFit="contain"
      cachePolicy="disk"
      transition={120}
      accessibilityIgnoresInvertColors
    />
  );
}

/** Soru görseli + resimden çıkarılmış yönerge satırı (uygulama yazar; ses düğmesi soru metniyle birlikte okur). */
export function ReadyStimulusView({
  image,
  note,
  stimW,
  maxH,
}: {
  image: ReadyImage | null;
  note: string | null;
  stimW: number;
  maxH: number;
}) {
  // Görselsiz (metne çevrilmiş) sorular: içerik sorunun kendisi → metin sorusu gibi büyük kart; sayı tablosu ızgara.
  const table = !image && note ? numberTable(note) : null;
  return (
    <View style={styles.wrap}>
      {image ? <ReadyImageView image={image} maxW={stimW} maxH={maxH} /> : null}
      {table ? (
        <View style={styles.table}>
          {table.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((cell, c) => (
                <Text key={c} style={[styles.cell, cell === '?' && styles.ask]}>
                  {cell}
                </Text>
              ))}
            </View>
          ))}
        </View>
      ) : note && !image ? (
        <View style={[styles.card, { maxWidth: stimW }]}>
          <Text style={styles.cardText}>{note}</Text>
        </View>
      ) : note ? (
        <Text style={styles.note}>{note}</Text>
      ) : null}
    </View>
  );
}

/** "4   5   9\n7   6   13\n8   9   ?" gibi eşit sütunlu sayı satırları → hücreler; tablo değilse null. */
function numberTable(note: string): string[][] | null {
  const rows = note.split('\n').map((l) => l.trim().split(/\s+/));
  const ok = rows.length > 1 && rows.every((r) => r.length > 1 && r.length === rows[0].length && r.every((c) => /^(\d+|\?)$/.test(c)));
  return ok ? rows : null;
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: S.sm },
  note: { ...T.body, color: C.text, textAlign: 'center', fontWeight: '700' },
  card: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: C.border,
    padding: S.lg,
  },
  cardText: { fontSize: 21, lineHeight: 30, fontWeight: '700', color: C.text, textAlign: 'center' },
  table: { borderWidth: 2, borderColor: C.border, borderRadius: R.md, overflow: 'hidden', backgroundColor: C.card },
  row: { flexDirection: 'row' },
  cell: {
    width: 64,
    paddingVertical: S.sm,
    fontSize: 26,
    fontWeight: '800',
    color: C.text,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  ask: { color: C.primary },
});
