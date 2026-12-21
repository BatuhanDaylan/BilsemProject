import { PICTURE_IMAGES } from '@/components/pictureImages';

import { pictureView, toQuestion, type BankQuestion } from '../bank';
import { parsePictures } from '../bankValidation';
import { PICTURE_KEY_RE, PICTURES } from '../pictures';
import { mulberry32 } from '../random';
import { questionSpeechText } from '../speech';

const base: BankQuestion = {
  id: 'q1',
  skill: 'verbal',
  difficulty: 2,
  instruction: 'Hangisi gelmeli?',
  content: 'Arı → Bal / İnek → ?',
  options: ['Süt', 'Yumurta', 'Yün', 'Ekmek'],
  answerIndex: 0,
  explanation: 'test',
};
const analogy = { kind: 'analogy' as const, a: 'ari', b: 'bal', c: 'inek', options: ['sut', 'yumurta', 'yun', 'ekmek'] };

describe('resim kütüphanesi', () => {
  it('anahtarlar geçerli; çizimli işaretlenenlerin dosyası bağlı (ve tersi)', () => {
    for (const k of Object.keys(PICTURES)) expect(k).toMatch(PICTURE_KEY_RE);
    const flagged = Object.keys(PICTURES).filter((k) => PICTURES[k].image).sort();
    expect(Object.keys(PICTURE_IMAGES).sort()).toEqual(flagged);
  });
});

describe('resimli sözel soru', () => {
  it('ilişki sorusu: emoji uyaran + resimli şıklar; cevap karıştırmada korunur', () => {
    const q = toQuestion(mulberry32(3), { ...base, pictures: analogy });
    expect(q.stimulus.type).toBe('emojiAnalogy');
    expect(q.options.every((o) => o.type === 'emoji')).toBe(true);
    const ans = q.options[q.answerIndex];
    expect(ans.type === 'emoji' && ans.item.label).toBe('Süt');
  });
  it('sesli okuma resimlerin ve şıkların adını söyler', () => {
    const text = questionSpeechText(toQuestion(mulberry32(1), { ...base, pictures: analogy }));
    expect(text).toContain('Arı, Bal. İnek, soru işareti.');
    expect(text).toContain('Süt');
  });
  // Çizimler geldikçe hangi kavramın çizimsiz kaldığı değişir: örnekler kütüphanenin o anki hâlinden seçilir.
  const plain = Object.keys(PICTURES).filter((k) => !PICTURES[k].image && !PICTURES[k].weak && !/^(kiz|erkek)\d$/.test(k));
  it('aynı görünen iki öğe → metin gösterim', () => {
    const [x, y, z, w] = plain;
    const p = { kind: 'analogy' as const, a: x, b: y, c: z, options: [z, w, plain[4], plain[5]] };
    expect(pictureView({ ...base, pictures: p })).toBeNull();
    expect(toQuestion(mulberry32(1), { ...base, pictures: p }).stimulus.type).toBe('text');
  });
  it('emojisi yanıltıcı (weak) kavram çizimsizken → metin gösterim, çizimi gelince resimli', () => {
    const weak = Object.keys(PICTURES).find((k) => PICTURES[k].weak && !PICTURES[k].image);
    const drawn = Object.keys(PICTURES).find((k) => PICTURES[k].weak && PICTURES[k].image);
    const p = (k: string) => ({ ...analogy, options: [k, 'yumurta', 'yun', 'ekmek'] });
    if (weak) expect(pictureView({ ...base, pictures: p(weak) })).toBeNull();
    if (drawn) expect(pictureView({ ...base, pictures: p(drawn) })?.options[0].image).toBe(drawn);
  });
  it('bilinmeyen anahtar → metin gösterim', () => {
    expect(pictureView({ ...base, pictures: { ...analogy, c: 'yok-boyle' } })).toBeNull();
  });
  it('mantık sorusu: isimli karakterler, şıklar isimle', () => {
    const q = toQuestion(mulberry32(2), {
      ...base,
      content: 'Ali, Burcu, Can ve Derin yarıştı.',
      options: ['Ali', 'Burcu', 'Can', 'Derin'],
      pictures: { kind: 'story', scene: 'kosu', cast: { Can: 'erkek2', Ali: 'erkek1', Derin: 'kiz2', Burcu: 'kiz1' }, things: [], options: ['erkek1', 'kiz1', 'erkek2', 'kiz2'] },
    });
    expect(q.stimulus.type).toBe('story');
    expect(q.stimulus.type === 'story' && q.stimulus.cast.map((c) => c.name)).toEqual(['Ali', 'Burcu', 'Can', 'Derin']);
    expect(q.options.map((o) => (o.type === 'emoji' ? o.item.name : null)).sort()).toEqual(['Ali', 'Burcu', 'Can', 'Derin']);
    expect(questionSpeechText(q)).toContain('Ali, Burcu, Can ve Derin yarıştı.');
  });
  it('bozuk biçim reddedilir', () => {
    expect(parsePictures({ ...analogy, options: ['sut'] })).toBeNull();
    expect(parsePictures({ kind: 'story', cast: [], things: [], options: ['a1', 'b2', 'c3', 'd4'] })).toBeNull();
    expect(parsePictures({ kind: 'x', options: ['a1', 'b2', 'c3', 'd4'] })).toBeNull();
    expect(parsePictures({ ...analogy, a: 'Büyük Harf' })).toBeNull();
  });
});
