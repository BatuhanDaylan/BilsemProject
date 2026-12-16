import { parsePendingChild, serializePendingChild, type PendingChild } from '../pendingChild';

describe('pendingChild (serileştirme ve ayrıştırma)', () => {
  it('geçerli çocuk bilgisi gidiş-dönüşte aynen korunur', () => {
    const child: PendingChild = { name: 'Çağrı İpek', grade: 2 };
    const raw = serializePendingChild(child);
    expect(parsePendingChild(raw)).toEqual(child);
  });

  it('serileştirme ve ayrıştırma baş/son boşlukları temizler', () => {
    const raw = serializePendingChild({ name: '  Ela  ', grade: 1 });
    expect(parsePendingChild(raw)).toEqual({ name: 'Ela', grade: 1 });
    expect(parsePendingChild(JSON.stringify({ name: '  Mert ', grade: 3 }))).toEqual({
      name: 'Mert',
      grade: 3,
    });
  });

  it('fazla alanlar varsa yalnızca ad ve sınıf alınır', () => {
    const raw = JSON.stringify({ name: 'Defne', grade: 2, extra: 'yoksay' });
    expect(parsePendingChild(raw)).toEqual({ name: 'Defne', grade: 2 });
  });

  it('boş veya tanımsız girdide null döner', () => {
    expect(parsePendingChild(null)).toBeNull();
    expect(parsePendingChild(undefined)).toBeNull();
    expect(parsePendingChild('')).toBeNull();
  });

  it('bozuk JSON veya nesne olmayan değerde null döner', () => {
    expect(parsePendingChild('{bozuk')).toBeNull();
    expect(parsePendingChild('null')).toBeNull();
    expect(parsePendingChild('[]')).toBeNull();
    expect(parsePendingChild('"Ela"')).toBeNull();
    expect(parsePendingChild('42')).toBeNull();
  });

  it('geçersiz sınıfta null döner', () => {
    expect(parsePendingChild(JSON.stringify({ name: 'Ela', grade: 0 }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 'Ela', grade: 4 }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 'Ela', grade: 1.5 }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 'Ela', grade: '2' }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 'Ela', grade: null }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 'Ela' }))).toBeNull();
  });

  it('boş ad, string olmayan ad veya 31+ karakterde null döner', () => {
    expect(parsePendingChild(JSON.stringify({ name: '', grade: 1 }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: '   ', grade: 1 }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 123, grade: 1 }))).toBeNull();
    expect(parsePendingChild(JSON.stringify({ name: 'a'.repeat(31), grade: 2 }))).toBeNull();
  });

  it('tam 30 karakterlik Türkçe adı kabul eder', () => {
    const name = 'Ş'.repeat(30);
    expect(parsePendingChild(JSON.stringify({ name, grade: 3 }))).toEqual({ name, grade: 3 });
  });
});
