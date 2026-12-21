import { assemble } from '../generators';
import { pictureLook } from '../pictures';
import { pick, randInt, sample, shuffle } from '../random';
import type { EmojiItem, Question, Rng } from '../types';
import { PICTURE_POOL } from './picturePool';

const seqKey = (items: readonly EmojiItem[]) => items.map(pictureLook).join('|');

export function generateMemoryRecognize(rng: Rng, d: number): Question {
  const count = [3, 3, 4, 4, 5][d - 1];
  const memorizeMs = (count + 2) * 1000;
  const picked = sample(rng, PICTURE_POOL, count + 3);
  const items = picked.slice(0, count);
  const correct = pick(rng, items);
  const distractors = picked.slice(count, count + 3);

  return assemble(
    rng,
    'memory',
    d,
    'Az önce hangi resim vardı?',
    { type: 'memoryItems', items, memorizeMs },
    correct,
    distractors,
    (item) => ({ type: 'emoji', item }),
    'recognize',
  );
}

export function generateMemoryMissingItem(rng: Rng, d: number): Question {
  const count = [3, 4, 4, 5, 6][d - 1];
  const memorizeMs = (count + 2) * 1000;
  const picked = sample(rng, PICTURE_POOL, count + 3);
  const items = picked.slice(0, count);
  const unseen = picked.slice(count, count + 3);
  const lostIdx = randInt(rng, 0, count - 1);
  const correct = items[lostIdx];
  const remaining = items.filter((_, i) => i !== lostIdx);
  const after = d >= 3 ? shuffle(rng, remaining) : remaining;

  // En çok 1 çeldirici cevap aşamasında hâlâ görünen resimlerden olabilir; kalanı hiç gösterilmemiş.
  const includeRemaining = d >= 3 && rng() < 0.5;
  const distractors = includeRemaining ? [pick(rng, remaining), unseen[0], unseen[1]] : unseen;

  return assemble(
    rng,
    'memory',
    d,
    'Hangi resim kayboldu?',
    { type: 'memoryItems', items, after, memorizeMs },
    correct,
    distractors,
    (item) => ({ type: 'emoji', item }),
    'missing-item',
  );
}

export function generateMemorySequenceRecall(rng: Rng, d: number): Question {
  const count = [3, 3, 4, 4, 5][d - 1];
  const memorizeMs = (count + 2) * 1000;
  const items = sample(rng, PICTURE_POOL, count);

  const candidates: EmojiItem[][] = [];
  // Komşu takaslar (en yakın çeldiriciler)
  for (let i = 0; i < count - 1; i++) {
    const swapped = [...items];
    [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
    candidates.push(swapped);
  }
  // Ters sıra
  candidates.push([...items].reverse());
  // Tüm ikili takaslar
  for (let i = 0; i < count; i++) {
    for (let j = i + 2; j < count; j++) {
      const swapped = [...items];
      [swapped[i], swapped[j]] = [swapped[j], swapped[i]];
      candidates.push(swapped);
    }
  }
  // Döngüsel kaydırmalar (deterministik yedek)
  for (let shift = 1; shift < count; shift++) {
    candidates.push([...items.slice(shift), ...items.slice(0, shift)]);
  }

  const seen = new Set<string>([seqKey(items)]);
  const distractors: EmojiItem[][] = [];
  for (const cand of shuffle(rng, candidates)) {
    const k = seqKey(cand);
    if (!seen.has(k)) {
      seen.add(k);
      distractors.push(cand);
      if (distractors.length === 3) break;
    }
  }

  return assemble(
    rng,
    'memory',
    d,
    'Resimler hangi sıradaydı?',
    { type: 'memorySequence', items, memorizeMs },
    items,
    distractors,
    (seq) => ({ type: 'emojiSequence', items: seq }),
    'sequence-recall',
  );
}

export function generateMemoryPairRecall(rng: Rng, d: number): Question {
  const pairCount = [2, 2, 3, 3, 4][d - 1];
  const memorizeMs = (pairCount * 2 + 2) * 1000;
  const picked = sample(rng, PICTURE_POOL, pairCount * 2 + 3);
  const pairs: [EmojiItem, EmojiItem][] = [];
  for (let i = 0; i < pairCount; i++) {
    pairs.push([picked[i * 2], picked[i * 2 + 1]]);
  }
  const unseen = picked.slice(pairCount * 2);

  const targetIdx = randInt(rng, 0, pairCount - 1);
  const askLeft = rng() < 0.5;
  const query = askLeft ? pairs[targetIdx][0] : pairs[targetIdx][1];
  const correct = askLeft ? pairs[targetIdx][1] : pairs[targetIdx][0];

  // Diğer çiftlerin eşleri öncelikli (yeterli çift varsa en az 2'si diğer çiftlerin eşlerinden).
  const otherPartners = shuffle(
    rng,
    pairs.filter((_, i) => i !== targetIdx).map((p) => (askLeft ? p[1] : p[0])),
  );
  const otherHeads = shuffle(
    rng,
    pairs.filter((_, i) => i !== targetIdx).map((p) => (askLeft ? p[0] : p[1])),
  );

  const distractors: EmojiItem[] = [];
  const seen = new Set<string>([pictureLook(query), pictureLook(correct)]);
  const tryAdd = (item: EmojiItem) => {
    const k = pictureLook(item);
    if (distractors.length < 3 && !seen.has(k)) {
      seen.add(k);
      distractors.push(item);
    }
  };
  otherPartners.forEach(tryAdd);
  otherHeads.forEach(tryAdd);
  unseen.forEach(tryAdd);

  return assemble(
    rng,
    'memory',
    d,
    `${query.label} resminin eşi hangisiydi?`,
    { type: 'memoryPairs', pairs, query, memorizeMs },
    correct,
    distractors,
    (item) => ({ type: 'emoji', item }),
    'pair-recall',
  );
}
