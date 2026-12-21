import { VARIANT_RE } from './variants';
import { PROCEDURAL_SKILLS, type ProceduralSkill, type Question, type ReadyImage, type Rng } from './types';

/**
 * Hazır görselli sorular (masaüstü paketlerinden `scripts/hazir-sorular/` ile aktarılır, DB `ready_questions`).
 * Soru, görsel ve şıklar paketteki gibidir; yalnızca biçim uyarlanır (kullanıcı kararı). Uygulama üreteç sorularıyla
 * yarı yarıya karıştırır (`READY_SHARE`).
 */
export type ReadyOption = { image: ReadyImage } | { text: string };

export type ReadyQuestion = {
  id: string;
  skill: ProceduralSkill;
  variant: string;
  difficulty: number; // 2-5 (paketin kolay/orta/zor/çok zor seviyesi)
  prompt: string;
  note: string | null;
  image: ReadyImage | null;
  study: { image: ReadyImage; prompt: string; seconds: number } | null;
  options: ReadyOption[];
  answer: number;
};

/** Becerinin sorularının yaklaşık bu kadarı hazır sorulardan gelir (havuzda uygun soru varsa). */
export const READY_SHARE = 0.5;
/** Hazır soru, hedef zorluktan en fazla bu kadar uzak olabilir; seviye 1'e hazır soru gelmez (paketlerde yok). */
const MAX_GAP = 1;

const FILE_RE = /^[a-z0-9-]{1,80}\.webp$/;
const PROC: ReadonlySet<string> = new Set(PROCEDURAL_SKILLS);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function parseImage(v: unknown): ReadyImage | null {
  if (!isObj(v)) return null;
  const { file, w, h } = v;
  if (typeof file !== 'string' || !FILE_RE.test(file)) return null;
  if (!Number.isInteger(w) || !Number.isInteger(h) || (w as number) < 1 || (h as number) < 1) return null;
  return { file, w: w as number, h: h as number };
}

/** Sunucudan gelen satırı doğrular (güvenilmez veri); bozuksa null döner, soru gösterilmez. */
export function parseReady(row: unknown): ReadyQuestion | null {
  if (!isObj(row)) return null;
  const { id, skill, variant, difficulty, prompt, note, image, study, options, answer } = row;
  if (typeof id !== 'string' || !/^[a-z0-9-]{1,60}$/.test(id)) return null;
  if (typeof skill !== 'string' || !PROC.has(skill)) return null;
  if (typeof variant !== 'string' || !VARIANT_RE.test(variant)) return null;
  if (!Number.isInteger(difficulty) || (difficulty as number) < 1 || (difficulty as number) > 5) return null;
  if (!isText(prompt, 200)) return null;
  if (note !== null && note !== undefined && !isText(note, 300)) return null; // metne çevrilmiş sayısal sorular
  const img = image === null || image === undefined ? null : parseImage(image);
  if (image && !img) return null;
  let st: ReadyQuestion['study'] = null;
  if (study !== null && study !== undefined) {
    if (!isObj(study)) return null;
    const si = parseImage(study.image);
    const sec = study.seconds;
    if (!si || !isText(study.prompt, 120) || !Number.isInteger(sec) || (sec as number) < 1 || (sec as number) > 60) return null;
    st = { image: si, prompt: study.prompt, seconds: sec as number };
  }
  if (!Array.isArray(options) || options.length < 2 || options.length > 6) return null;
  const opts: ReadyOption[] = [];
  for (const o of options) {
    if (!isObj(o)) return null;
    if ('image' in o) {
      const oi = parseImage(o.image);
      if (!oi) return null;
      opts.push({ image: oi });
    } else if (isText(o.text, 40)) {
      opts.push({ text: o.text });
    } else return null;
  }
  if (!Number.isInteger(answer) || (answer as number) < 0 || (answer as number) >= opts.length) return null;
  return {
    id,
    skill: skill as ProceduralSkill,
    variant,
    difficulty: difficulty as number,
    prompt,
    note: typeof note === 'string' ? note : null,
    image: img,
    study: st,
    options: opts,
    answer: answer as number,
  };
}

export const READY_PREFIX = 'ready-';
export const readyId = (questionId: string) => (questionId.startsWith(READY_PREFIX) ? questionId.slice(READY_PREFIX.length) : null);

/** Hazır soruyu uygulamanın soru biçimine çevirir; şık sırası paketteki gibi kalır (ör. "1, 2, 3, 4"). */
export function readyToQuestion(r: ReadyQuestion): Question {
  return {
    id: READY_PREFIX + r.id,
    skill: r.skill,
    difficulty: r.difficulty,
    prompt: r.prompt,
    variant: r.variant,
    stimulus: {
      type: 'image',
      image: r.image,
      note: r.note,
      study: r.study ? { image: r.study.image, prompt: r.study.prompt } : null,
      ...(r.study ? { memorizeMs: r.study.seconds * 1000 } : {}),
    },
    options: r.options.map((o) => ('image' in o ? { type: 'image', image: o.image } : { type: 'text', value: o.text })),
    answerIndex: r.answer,
  };
}

/**
 * Becerinin hazır sorularından hedef zorluğa en yakın, yakın zamanda görülmemiş olanı seçer.
 * `variant` verilirse yalnızca o tip. Uygun soru yoksa (ör. seviye 1) null: üreteç kullanılır.
 */
export function pickReady(
  rng: Rng,
  pool: readonly ReadyQuestion[],
  skill: ProceduralSkill,
  difficulty: number,
  recent: ReadonlySet<string>,
  variant?: string,
): ReadyQuestion | null {
  const near = pool.filter(
    (r) => r.skill === skill && (!variant || r.variant === variant) && Math.abs(r.difficulty - difficulty) <= MAX_GAP,
  );
  if (!near.length || difficulty <= 1) return null;
  const fresh = near.filter((r) => !recent.has(READY_PREFIX + r.id));
  const candidates = fresh.length ? fresh : near;
  const best = Math.min(...candidates.map((r) => Math.abs(r.difficulty - difficulty)));
  const top = candidates.filter((r) => Math.abs(r.difficulty - difficulty) === best);
  return top[Math.floor(rng() * top.length)];
}
