import {
  generateMatrix,
  generateMemory,
  generateMirror,
  generateNumber,
  generatePattern,
  generateRotation,
} from '../generators';
import { mulberry32 } from '../random';
import {
  MEMORIZE_PROMPT,
  SPEECH_LANGUAGE,
  SPEECH_RATE,
  questionSpeechText,
  shouldAutoSpeak,
} from '../speech';
import type { Question } from '../types';

describe('speech sabitleri ve sınıf kuralı', () => {
  test('Türkçe dil kodu ve 0.9 hız kullanılır', () => {
    expect(SPEECH_LANGUAGE).toBe('tr-TR');
    expect(SPEECH_RATE).toBe(0.9);
    expect(MEMORIZE_PROMPT).toBe('Kutuları aklında tut!');
  });

  test('shouldAutoSpeak yalnızca 1. sınıfta true döner', () => {
    expect(shouldAutoSpeak(1)).toBe(true);
    expect(shouldAutoSpeak(2)).toBe(false);
    expect(shouldAutoSpeak(3)).toBe(false);
    expect(shouldAutoSpeak(0)).toBe(false);
    expect(shouldAutoSpeak(null)).toBe(false);
    expect(shouldAutoSpeak(undefined)).toBe(false);
  });
});

describe('questionSpeechText', () => {
  test('şekil, sayı, bellek, ayna ve döndürme sorularında yalnızca yönerge okunur', () => {
    const rng = mulberry32(42);
    const questions = [
      generatePattern(rng, 2),
      generateMatrix(rng, 2),
      generateNumber(rng, 2),
      generateMemory(rng, 2),
      generateMirror(rng, 2),
      generateRotation(rng, 2),
    ];

    for (const q of questions) {
      expect(questionSpeechText(q)).toBe(q.prompt.trim());
    }
  });

  test('sözel soruda yönerge, soru metni ve seçenekler sırasıyla eklenir', () => {
    const verbal: Question = {
      id: 'bank-v1',
      skill: 'verbal',
      difficulty: 1,
      prompt: '  Hangisi diğerlerinden farklı?  ',
      stimulus: { type: 'text', text: '  Elma, armut, havuç, muz  ' },
      options: [
        { type: 'text', value: ' Elma ' },
        { type: 'text', value: 'Armut.' },
        { type: 'text', value: 'Havuç!' },
        { type: 'text', value: 'Muz' },
      ],
      answerIndex: 2,
    };

    const text = questionSpeechText(verbal);
    expect(text).toBe(
      'Hangisi diğerlerinden farklı? Elma, armut, havuç, muz. Birinci seçenek: Elma. İkinci seçenek: Armut. Üçüncü seçenek: Havuç! Dördüncü seçenek: Muz.',
    );
    expect(text).not.toContain('..');
  });

  test('metin uyaranı olup seçenekleri metin olmayan soruda yalnızca yönerge ve soru metni okunur', () => {
    const mixed: Question = {
      id: 'mixed-1',
      skill: 'verbal',
      difficulty: 1,
      prompt: 'Doğru sayıyı bul',
      stimulus: { type: 'text', text: 'İki ile üçün toplamı kaçtır?' },
      options: [
        { type: 'number', value: 4 },
        { type: 'number', value: 5 },
        { type: 'number', value: 6 },
        { type: 'number', value: 7 },
      ],
      answerIndex: 1,
    };

    expect(questionSpeechText(mixed)).toBe('Doğru sayıyı bul. İki ile üçün toplamı kaçtır?');
  });
});
