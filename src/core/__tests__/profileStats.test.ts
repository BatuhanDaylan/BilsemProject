import { initialAdventure } from '../adventure';
import { maskEmail, strengthText, totalStars } from '../profileStats';

describe('totalStars', () => {
  test('boş durumda 0 döner', () => {
    expect(totalStars({}, initialAdventure, {})).toBe(0);
  });

  test('konu, durak ve deneme yıldızlarını toplar', () => {
    expect(
      totalStars(
        { pattern: 3, matrix: 1 },
        { reached: 3, stars: { 1: 3, 2: 0 } },
        { 1: 17, 2: 5 },
      ),
    ).toBe(10);
  });

  test('deneme rekorlarında examStars eşiklerini kullanır', () => {
    expect(totalStars({}, initialAdventure, { 1: 13 })).toBe(2);
    expect(totalStars({}, initialAdventure, { 1: 7, 2: 8, 3: 13, 4: 17 })).toBe(6);
  });

  test('tanımsız konu yıldızlarını güvenle atlar', () => {
    expect(totalStars({ pattern: undefined, matrix: 2 }, initialAdventure, {})).toBe(2);
  });
});

describe('strengthText', () => {
  test.each([
    [3, 'Güçlü yönün'],
    [2, 'İyi gidiyorsun'],
    [1, 'Biraz daha çalışalım'],
    [0, 'Henüz keşfetmedin'],
  ] as const)('%i yıldız → %s', (stars, expected) => {
    expect(strengthText(stars)).toBe(expected);
  });
});

describe('maskEmail', () => {
  it('yerel kısmın yalnız ilk iki harfini gösterir, alan adını korur', () => {
    expect(maskEmail('ornekveli@site.com')).toBe('or***@site.com');
  });
  it('kısa yerel kısımda harflerin hepsini açmaz', () => {
    expect(maskEmail('ab@x.co')).toBe('a***@x.co');
    expect(maskEmail('a@x.co')).toBe('***@x.co');
  });
  it('geçersiz biçimde yalnız yıldız döner', () => {
    expect(maskEmail('ornek')).toBe('***');
    expect(maskEmail('@x.co')).toBe('***');
    expect(maskEmail('a@')).toBe('***');
  });
});
