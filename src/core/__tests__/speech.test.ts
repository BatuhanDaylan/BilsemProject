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
  parseSoundSetting,
  questionSpeechParts,
  questionSpeechText,
  speechClipCandidates,
  speechClipKey,
  soundDefault,
  pickVoice,
} from '../speech';
import type { Question } from '../types';

describe('speech sabitleri ve sınıf kuralı', () => {
  test('Türkçe dil kodu ve 0.9 hız kullanılır', () => {
    expect(SPEECH_LANGUAGE).toBe('tr-TR');
    expect(SPEECH_RATE).toBe(0.9);
    expect(MEMORIZE_PROMPT).toBe('Kutuları aklında tut!');
  });

  test('kayıt yoksa ses yalnızca 1. sınıfta açık başlar', () => {
    expect(soundDefault(1)).toBe(true);
    expect(soundDefault(2)).toBe(false);
    expect(soundDefault(3)).toBe(false);
    expect(soundDefault(0)).toBe(false);
    expect(soundDefault(null)).toBe(false);
    expect(soundDefault(undefined)).toBe(false);
  });

  test('kayıtlı ses ayarı sınıf varsayılanını ezer', () => {
    expect(parseSoundSetting('1', 2)).toBe(true);
    expect(parseSoundSetting('0', 1)).toBe(false);
  });

  test('kayıt yok veya bozuksa sınıf varsayılanı kullanılır', () => {
    expect(parseSoundSetting(null, 1)).toBe(true);
    expect(parseSoundSetting(null, 2)).toBe(false);
    expect(parseSoundSetting('evet', 1)).toBe(true);
    expect(parseSoundSetting('', 3)).toBe(false);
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
      variant: 'genel',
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
      variant: 'genel',
    };

    expect(questionSpeechText(mixed)).toBe('Doğru sayıyı bul. İki ile üçün toplamı kaçtır?');
  });
});

describe('pickVoice', () => {
  it('Türkçe yerel sesi ağ sesine tercih eder', () => {
    expect(
      pickVoice([
        { identifier: 'en-us-x-sfg-local', language: 'en-US' },
        { identifier: 'tr-tr-x-mfm-network', language: 'tr-TR' },
        { identifier: 'tr-tr-x-mfm-local', language: 'tr-TR' },
      ]),
    ).toBe('tr-tr-x-mfm-local');
  });
  it('iOS adlarında ağ işareti yoksa ilk Türkçe sesi alır', () => {
    expect(pickVoice([{ identifier: 'com.apple.voice.compact.tr-TR.Yelda', language: 'tr-TR' }])).toBe(
      'com.apple.voice.compact.tr-TR.Yelda',
    );
  });
  it('Türkçe ses yoksa null (cihaz varsayılanı)', () => {
    expect(pickVoice([{ identifier: 'en-us-x-sfg-local', language: 'en-US' }])).toBeNull();
  });
});

describe('hazır ses parçaları', () => {
  it('metin, parçaların boşlukla birleşimidir', () => {
    const q = { prompt: 'Hangisi farklı', stimulus: { type: 'text', text: 'Elma, armut' }, options: [], skill: 'verbal' } as unknown as Parameters<typeof questionSpeechParts>[0];
    expect(questionSpeechParts(q)).toEqual(['Hangisi farklı.', 'Elma, armut.']);
    expect(questionSpeechText(q)).toBe('Hangisi farklı. Elma, armut.');
  });

  it('anahtar kararlı, boşluğa duyarsız ve 8 haneli', () => {
    expect(speechClipKey('Kutuları aklında tut!')).toBe(speechClipKey('  Kutuları   aklında tut! '));
    expect(speechClipKey('a')).not.toBe(speechClipKey('b'));
    expect(speechClipKey('Kutuları aklında tut!')).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('speechClipCandidates', () => {
  it('şıkta tamamı ve sıra + değer adayları', () => {
    expect(speechClipCandidates('Birinci seçenek: ARABA.')).toEqual([['Birinci seçenek: ARABA.'], ['Birinci seçenek:', 'ARABA.']]);
  });
  it('şık olmayan parçada yalnızca kendisi', () => {
    expect(speechClipCandidates(' Kutuları aklında tut! ')).toEqual([['Kutuları aklında tut!']]);
  });
});
