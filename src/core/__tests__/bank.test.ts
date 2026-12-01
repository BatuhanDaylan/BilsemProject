import { newProfile } from '../adaptive';
import { bankId, isSkillVisible, pickBankQuestion, type BankQuestion } from '../bank';
import { foldTr, itemKey, validateBankItem } from '../bankValidation';
import { nextQuestion } from '../next';
import { mulberry32 } from '../random';

const raw = {
  difficulty: 2,
  instruction: 'Hangisi diğerlerinden farklı?',
  content: 'Elma, armut, havuç, muz',
  options: ['Elma', 'Armut', 'Havuç', 'Muz'],
  answerIndex: 2,
  explanation: 'Havuç sebzedir, diğerleri meyvedir.',
};

describe('validateBankItem (güvenilmez LLM çıktısı)', () => {
  test('geçerli öğe kabul edilir, boşluklar kırpılır', () => {
    const v = validateBankItem({ ...raw, instruction: '  Hangisi diğerlerinden farklı?  ' }, 'verbal');
    expect(v).toEqual({ ok: true, item: { ...raw, skill: 'verbal' } });
  });

  test('metin olarak gelen sayılar kabul edilir', () => {
    expect(validateBankItem({ ...raw, difficulty: '2', answerIndex: '2' }, 'verbal').ok).toBe(true);
  });

  test.each([
    ['nesne değil', 'metin'],
    ['3 seçenek', { ...raw, options: ['a', 'b', 'c'] }],
    ['tekrar eden seçenek (Türkçe harf farkıyla)', { ...raw, options: ['Işık', 'isik', 'Ay', 'Yıldız'] }],
    ['boş seçenek', { ...raw, options: ['a', ' ', 'c', 'd'] }],
    ['cevap indeksi 4', { ...raw, answerIndex: 4 }],
    ['cevap indeksi 1.5', { ...raw, answerIndex: 1.5 }],
    ['zorluk 0', { ...raw, difficulty: 0 }],
    ['açıklama yok', { ...raw, explanation: undefined }],
    ['çok uzun seçenek', { ...raw, options: ['a'.repeat(31), 'b', 'c', 'd'] }],
  ])('reddedilir: %s', (_name, input) => {
    expect(validateBankItem(input, 'verbal').ok).toBe(false);
  });
});

test('foldTr Türkçe harfleri ve İ/I tuzağını katlar', () => {
  expect(foldTr('IŞIK İdeal Çiğdem')).toBe('isik ideal cigdem');
  expect(itemKey({ instruction: 'Hangisi farklı?', content: 'Elma!' })).toBe(itemKey({ instruction: 'hangisi FARKLI', content: 'elma' }));
});

const bank: BankQuestion[] = [1, 2, 3, 3, 5].map((difficulty, i) => ({
  ...raw,
  skill: 'verbal',
  difficulty,
  id: `q${i}`,
}));

test('karıştırılmış seçeneklerde cevap indeksi hâlâ doğru metni gösterir', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const q = pickBankQuestion(mulberry32(seed), bank, 2, new Set())!;
    const answer = q.options[q.answerIndex];
    expect(answer).toEqual({ type: 'text', value: 'Havuç' });
  }
});

test('hedef zorluğa en yakın ve yakında görülmemiş soru seçilir', () => {
  const rng = mulberry32(1);
  expect(bankId(pickBankQuestion(rng, bank, 5, new Set())!.id)).toBe('q4');
  expect(bankId(pickBankQuestion(rng, bank, 3, new Set(['q2']))!.id)).toBe('q3');
  // Hepsi görüldüyse yine soru döner (küçük havuz).
  expect(pickBankQuestion(rng, bank, 3, new Set(bank.map((q) => q.id)))).not.toBeNull();
  expect(pickBankQuestion(rng, [], 3, new Set())).toBeNull();
});

test('banka boşken sözel soru hiç gelmez; doluyken gelir ve tekrar listesine girer', () => {
  const rng = mulberry32(7);
  const recent: string[] = [];
  for (let i = 0; i < 300; i++) expect(nextQuestion(rng, newProfile(), [], recent).skill).not.toBe('verbal');
  const skills = new Set(Array.from({ length: 300 }, () => nextQuestion(rng, newProfile(), bank, recent).skill));
  expect(skills.has('verbal')).toBe(true);
  expect(recent.length).toBeGreaterThan(0);
  expect(recent.length).toBeLessThanOrEqual(30);
});

test('küçük havuzda aynı banka sorusu üst üste gelmez ve hepsi sırayla döner', () => {
  const small = bank.slice(0, 3);
  const rng = mulberry32(11);
  const recent: string[] = [];
  const seen: string[] = [];
  for (let i = 0; i < 400 && seen.length < 60; i++) {
    const q = nextQuestion(rng, newProfile(), small, recent, 'verbal');
    if (q.skill === 'verbal') seen.push(bankId(q.id)!);
  }
  seen.forEach((id, i) => i > 0 && expect(id).not.toBe(seen[i - 1]));
  expect(new Set(seen).size).toBe(3);
  expect(recent.length).toBeLessThanOrEqual(2);
});

test('tek soruluk bankada liste boş kalır, döngü takılmaz', () => {
  const recent: string[] = [];
  const rng = mulberry32(5);
  for (let i = 0; i < 50; i++) nextQuestion(rng, newProfile(), bank.slice(0, 1), recent, 'verbal');
  expect(recent).toEqual([]);
});

test('banka becerisi: bankada soru yoksa ve hiç cevap verilmemişse gizli', () => {
  expect(isSkillVisible('verbal', 0, 0)).toBe(false);
  expect(isSkillVisible('verbal', 3, 0)).toBe(true);
  expect(isSkillVisible('verbal', 0, 2)).toBe(true); // geçmiş cevapları kaybolmasın
  expect(isSkillVisible('matrix', 0, 0)).toBe(true);
});
