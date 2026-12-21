import type { BankItem } from './bankValidation';
import { isAvatar, pictureItem, pictureLook } from './pictures';
import { shuffle } from './random';
import { BANK_SKILLS, type Choice, type EmojiItem, type Question, type Rng, type Skill, type Stimulus } from './types';

/** Sunucudan gelen onaylı soru (id ile). */
export type BankQuestion = BankItem & { id: string };

/**
 * Havuzdan hedef zorluğa en yakın, yakın zamanda görülmemiş soruyu seç.
 * Görülmemiş kalmadıysa yine en yakını ver (havuz küçükken soru tekrar edebilir).
 */
export function pickBankQuestion(
  rng: Rng,
  pool: BankQuestion[],
  difficulty: number,
  recent: ReadonlySet<string>,
): Question | null {
  if (!pool.length) return null;
  const fresh = pool.filter((q) => !recent.has(q.id));
  const candidates = fresh.length ? fresh : pool;
  const best = Math.min(...candidates.map((q) => Math.abs(q.difficulty - difficulty)));
  const near = candidates.filter((q) => Math.abs(q.difficulty - difficulty) === best);
  return toQuestion(rng, near[Math.floor(rng() * near.length)]);
}

/** Seçenekleri karıştır (cevap hep aynı konumda olmasın), cevap indeksini yeniden hesapla. */
export function toQuestion(rng: Rng, q: BankQuestion): Question {
  const order = shuffle(rng, [0, 1, 2, 3]);
  const pictured = pictureView(q);
  return {
    id: `bank-${q.id}`,
    skill: q.skill,
    difficulty: q.difficulty,
    prompt: pictured?.prompt ?? q.instruction,
    stimulus: pictured?.stimulus ?? { type: 'text', text: q.content },
    options: order.map((i): Choice => (pictured ? { type: 'emoji', item: pictured.options[i] } : { type: 'text', value: q.options[i] })),
    answerIndex: order.indexOf(q.answerIndex),
    variant: 'genel',
  };
}

/**
 * Resimli gösterim (1. sınıf okuyamaz). Bilinmeyen anahtar ya da ekranda aynı görünen iki öğe (ör. çizimi henüz
 * gelmemiş "kesmek" ile "makas" aynı emoji) varsa null → soru metin olarak gösterilir (yanlış soru göstermektense).
 */
export function pictureView(q: BankQuestion): { stimulus: Stimulus; options: EmojiItem[]; prompt?: string } | null {
  const p = q.pictures;
  if (!p) return null;
  const options = p.options.map((k, i) => pictureItem(k, isAvatar(k) ? q.options[i] : undefined));
  if (!options.every((o): o is EmojiItem => o !== null)) return null;
  if (p.kind === 'analogy') {
    const [a, b, c] = [pictureItem(p.a), pictureItem(p.b), pictureItem(p.c)];
    if (!a || !b || !c) return null;
    const looks = [c, ...options].map(pictureLook);
    if (new Set(looks).size !== looks.length || pictureLook(a) === pictureLook(b)) return null;
    return { stimulus: { type: 'emojiAnalogy', a, b, c }, options, prompt: 'Resimler arasındaki ilişkiye göre soru işaretinin yerine hangisi gelmeli?' };
  }
  // Veritabanı (jsonb) anahtar sırasını korumaz: kişiler metinde geçtiği sırayla.
  const at = (name: string) => (q.content.indexOf(name) + 1 || Infinity);
  const cast = Object.entries(p.cast)
    .sort(([x], [y]) => at(x) - at(y))
    .map(([name, k]) => pictureItem(k, name));
  const things = p.things.map((k) => pictureItem(k));
  const scene = p.scene ? pictureItem(p.scene) : undefined;
  if (!cast.every((c): c is EmojiItem => c !== null) || !things.every((t): t is EmojiItem => t !== null) || scene === null) return null;
  // Aynı görünen iki karakter ya da iki şık ayırt edilemez.
  const castLooks = cast.map(pictureLook);
  const optionLooks = options.map((o) => `${pictureLook(o)}|${o.name ?? ''}`);
  if (new Set(castLooks).size !== castLooks.length || new Set(optionLooks).size !== 4) return null;
  return { stimulus: { type: 'story', text: q.content, ...(scene ? { scene } : {}), cast, things }, options };
}

/** Banka becerisi ancak bankada soru varsa veya daha önce cevap verildiyse gösterilir (boşsa hep "henüz yok" kalırdı). */
export const isSkillVisible = (skill: Skill, bankSize: number, attempts: number) =>
  !(BANK_SKILLS as readonly Skill[]).includes(skill) || bankSize > 0 || attempts > 0;

/** Banka sorusunun sunucu id'si (prosedürel soruda null). */
export const bankId = (questionId: string) => (questionId.startsWith('bank-') ? questionId.slice(5) : null);
