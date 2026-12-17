import {
  newProfile,
  pickSkill,
  mergeProfiles,
  sanitizeProfile,
  targetDifficulty,
  update,
  weakestSkill,
  weakestSkills,
  type Profile,
} from '../adaptive';
import { CATEGORIES, categoryOf } from '../categories';
import { buildExam } from '../exam';
import { mulberry32 } from '../random';
import { PROCEDURAL_SKILLS, SKILLS, type Skill } from '../types';

test('doğru cevap yeteneği artırır, yanlış düşürür', () => {
  const p = newProfile();
  expect(update(p, 'matrix', 2, true).matrix.ability).toBeGreaterThan(p.matrix.ability);
  expect(update(p, 'matrix', 2, false).matrix.ability).toBeLessThan(p.matrix.ability);
  expect(update(p, 'matrix', 2, true).matrix).toMatchObject({ attempts: 1, correct: 1 });
});

test('zor soruyu bilmek kolay soruyu bilmekten çok kazandırır', () => {
  const p = newProfile();
  expect(update(p, 'number', 5, true).number.ability).toBeGreaterThan(update(p, 'number', 1, true).number.ability);
});

test('hedef zorluk 1-5 aralığında ve yetenekle artar', () => {
  expect(targetDifficulty(-10)).toBe(1);
  expect(targetDifficulty(10)).toBe(5);
  expect(targetDifficulty(4)).toBeGreaterThan(targetDifficulty(2));
});

test('soğuk başlangıçta denenmemiş beceriler seçilir', () => {
  const p = { ...newProfile(), pattern: { ability: 1, attempts: 5, correct: 0 } };
  const rng = mulberry32(1);
  for (let i = 0; i < 100; i++) expect(pickSkill(p, rng)).not.toBe('pattern');
});

test('soğuk başlangıç sonrası en zayıf beceri en sık seçilir', () => {
  const p = Object.fromEntries(SKILLS.map((s) => [s, { ability: 4, attempts: 5, correct: 4 }])) as Profile;
  p.memory = { ability: 1, attempts: 5, correct: 1 };
  const rng = mulberry32(42);
  const count: Record<string, number> = {};
  for (let i = 0; i < 2000; i++) {
    const s = pickSkill(p, rng);
    count[s] = (count[s] ?? 0) + 1;
  }
  SKILLS.filter((s) => s !== 'memory').forEach((s) => expect(count.memory).toBeGreaterThan(count[s] * 2));
});

test('odak beceri verilince çoğunlukla o seçilir', () => {
  const rng = mulberry32(3);
  let hits = 0;
  for (let i = 0; i < 1000; i++) if (pickSkill(newProfile(), rng, 'number') === 'number') hits++;
  expect(hits).toBeGreaterThan(650);
});

test('simülasyon: zayıf beceriye sahip öğrenciyi motor tespit eder', () => {
  // Gerçek yetenekler: bellek zayıf. Öğrenci P(doğru) olasılığıyla cevaplar.
  const real: Record<Skill, number> = {
    pattern: 4,
    matrix: 4,
    number: 3.5,
    memory: 1.5,
    mirror: 3.5,
    rotation: 4,
    analogy: 3.5,
    cipher: 3.5,
    subgrid: 3.5,
    complete: 3.5,
    odd: 3.5,
    shadow: 3.5,
    assemble: 3.5,
    cubes: 3.5,
    relation: 3.5,
    balance: 3.5,
    fold: 3.5,
    closure: 3.5,
    puzzle: 3.5,
    hidden: 3.5,
    count: 3.5,
    topview: 3.5,
    span: 3.5,
    difference: 3.5,
    constancy: 3.5,
    negative: 3.5,
    cubenet: 3.5,
    path: 3.5,
    verbal: 3.5,
  };
  // Tek tohum şansa bağlı (22 beceride 120 soruyla eski düzen de ~%56 tutuyordu); 20 tohumda, beceri başına ~30 soruyla bak (büyük kategorideki seyrek beceriler gürültülü).
  let weakest = 0;
  let top3 = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const rng = mulberry32(seed);
    let p = newProfile();
    for (let i = 0; i < 30 * SKILLS.length; i++) {
      const skill = pickSkill(p, rng);
      const d = targetDifficulty(p[skill].ability);
      const correct = rng() < 1 / (1 + Math.exp(-(real[skill] - d)));
      p = update(p, skill, d, correct);
    }
    if (weakestSkill(p) === 'memory') weakest++;
    if (SKILLS.filter((s) => p[s].ability < p.memory.ability).length <= 2) top3++;
  }
  expect(weakest).toBeGreaterThanOrEqual(14);
  expect(top3).toBeGreaterThanOrEqual(18);
});

test('deneme: banka boşsa yalnızca prosedürel beceriler, her kategoriden soru', () => {
  const exam = buildExam(mulberry32(5));
  expect(exam).toHaveLength(20);
  exam.forEach((q) => expect(PROCEDURAL_SKILLS as readonly string[]).toContain(q.skill));
  CATEGORIES.forEach((c) => expect(exam.some((q) => categoryOf(q.skill) === c)).toBe(true));
});

describe('sanitizeProfile (kayıttan gelen güvenilmez veri)', () => {
  test('geçerli kayıt aynen korunur', () => {
    const p = update(newProfile(), 'number', 3, true);
    expect(sanitizeProfile(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });

  test.each([null, 'metin', 42, []])('nesne değilse varsayılan: %p', (raw) => {
    expect(sanitizeProfile(raw)).toEqual(newProfile());
  });

  test('bozuk beceri varsayılana döner, sağlamlar korunur, sonuç NaN üretmez', () => {
    const good = { ability: 3, attempts: 4, correct: 2 };
    const p = sanitizeProfile({
      pattern: { ability: 'x', attempts: 1, correct: 0 },
      matrix: { ability: 2 }, // eksik sayaçlar
      number: { ability: 2, attempts: 1, correct: 5 }, // doğru > deneme
      memory: good,
    });
    expect(p.pattern).toEqual(newProfile().pattern);
    expect(p.matrix).toEqual(newProfile().matrix);
    expect(p.number).toEqual(newProfile().number);
    expect(p.memory).toEqual(good);
    expect(Number.isNaN(update(p, 'pattern', 2, true).pattern.ability)).toBe(false);
  });

  test('aralık dışı yetenek sınırlara çekilir', () => {
    expect(sanitizeProfile({ memory: { ability: 99, attempts: 1, correct: 1 } }).memory.ability).toBe(5.5);
  });
});

test('mergeProfiles: beceri başına daha çok denenmiş olan kazanır', () => {
  const local = update(update(newProfile(), 'memory', 2, true), 'memory', 2, true); // memory: 2 deneme
  const remote = update(newProfile(), 'number', 3, false); // number: 1 deneme, memory: 0
  const m = mergeProfiles(local, remote);
  expect(m.memory).toEqual(local.memory);
  expect(m.number).toEqual(remote.number);
  expect(mergeProfiles(remote, local)).toEqual(m); // sıra fark etmez
});

describe('weakestSkill: yeterli veri olmadan "en zayıf" denmez', () => {
  const answer = (p: Profile, skill: Skill, n: number, correct: boolean) => {
    for (let i = 0; i < n; i++) p = update(p, skill, 2, correct);
    return p;
  };
  test('tek beceri denenmişse (doğru bile olsa) null', () => {
    expect(weakestSkill(answer(newProfile(), 'number', 5, true))).toBeNull();
  });
  test('ikinci becerinin 3 cevabı yoksa null', () => {
    expect(weakestSkill(answer(answer(newProfile(), 'number', 5, true), 'memory', 2, false))).toBeNull();
  });
  test('iki beceride ≥3 cevap varsa düşük olan seçilir; az cevaplı beceri aday değil', () => {
    let p = answer(newProfile(), 'number', 4, true);
    p = answer(p, 'memory', 3, false);
    p = answer(p, 'matrix', 1, false); // 1 cevap: en düşük olsa da aday değil
    expect(weakestSkill(p)).toBe('memory');
  });
  test('exclude edilen beceri en zayıf olsa da atlanır', () => {
    let p = answer(newProfile(), 'number', 4, true);
    p = answer(p, 'matrix', 4, true);
    p = answer(p, 'verbal', 4, false); // en zayıf ama çalışılamıyor (banka boş)
    expect(weakestSkill(p)).toBe('verbal');
    expect(weakestSkill(p, ['verbal'])).not.toBe('verbal');
    expect(weakestSkill(p, ['verbal'])).not.toBeNull();
  });
  test('exclude sonrası tek aday kalınca null', () => {
    let p = answer(newProfile(), 'number', 4, true);
    p = answer(p, 'verbal', 4, false);
    expect(weakestSkill(p)).toBe('verbal');
    expect(weakestSkill(p, ['verbal'])).toBeNull();
  });
});

describe('weakestSkills', () => {
  test('boş profilde (hiç denenmemiş) boş dizi döner', () => {
    expect(weakestSkills(newProfile(), 2)).toEqual([]);
  });

  test('yalnız denenmiş becerileri yeteneğe göre artan sırada döner', () => {
    const p = newProfile();
    p.number = { ability: 3.4, attempts: 2, correct: 2 };
    p.shadow = { ability: 1.2, attempts: 1, correct: 0 };
    p.matrix = { ability: 2.1, attempts: 3, correct: 2 };
    // Diğer beceriler attempts=0 (ability=2.0) olduğu hâlde listeye girmez.
    expect(weakestSkills(p, 5)).toEqual(['shadow', 'matrix', 'number']);
  });

  test('n sınırına uyar (0/negatif → [], küçük n → ilk n beceri)', () => {
    const p = newProfile();
    p.pattern = { ability: 4.0, attempts: 2, correct: 2 };
    p.memory = { ability: 1.1, attempts: 1, correct: 0 };
    p.shadow = { ability: 1.8, attempts: 2, correct: 1 };
    p.number = { ability: 2.5, attempts: 2, correct: 1 };

    expect(weakestSkills(p, 0)).toEqual([]);
    expect(weakestSkills(p, -2)).toEqual([]);
    expect(weakestSkills(p, 1)).toEqual(['memory']);
    expect(weakestSkills(p, 2)).toEqual(['memory', 'shadow']);
    expect(weakestSkills(p, 3)).toEqual(['memory', 'shadow', 'number']);
  });
});
