import { CHILD_NAME_MAX_LENGTH, isValidGrade, VALID_GRADES, validateChildInput } from '../childForm';

describe('childForm sabitleri ve isValidGrade', () => {
  it('sınıf seçenekleri 1, 2 ve 3; ad sınırı 30 karakter', () => {
    expect(VALID_GRADES).toEqual([1, 2, 3]);
    expect(CHILD_NAME_MAX_LENGTH).toBe(30);
  });

  it('yalnızca 1, 2, 3 geçerli sınıf sayılır', () => {
    expect(isValidGrade(1)).toBe(true);
    expect(isValidGrade(2)).toBe(true);
    expect(isValidGrade(3)).toBe(true);
    expect(isValidGrade(null)).toBe(false);
    expect(isValidGrade(undefined)).toBe(false);
    expect(isValidGrade(0)).toBe(false);
    expect(isValidGrade(4)).toBe(false);
    expect(isValidGrade(-1)).toBe(false);
    expect(isValidGrade(1.5)).toBe(false);
    expect(isValidGrade(Number.NaN)).toBe(false);
    expect(isValidGrade('2')).toBe(false);
  });
});

describe('validateChildInput', () => {
  it('boş veya yalnızca boşluklu adı reddeder', () => {
    expect(validateChildInput('', 1)).toEqual({
      ok: false,
      error: 'Lütfen çocuğunuzun adını veya takma adını yazın.',
    });
    expect(validateChildInput('   \t\n  ', 2)).toEqual({
      ok: false,
      error: 'Lütfen çocuğunuzun adını veya takma adını yazın.',
    });
  });

  it('baş/son boşlukları kırpar ve 1-30 karakter arası geçerli adı kabul eder', () => {
    expect(validateChildInput('  Ela  ', 2)).toEqual({
      ok: true,
      value: { name: 'Ela', grade: 2 },
    });
    expect(validateChildInput('A', 1)).toEqual({
      ok: true,
      value: { name: 'A', grade: 1 },
    });
    const maxName = 'a'.repeat(30);
    expect(validateChildInput(`  ${maxName}  `, 3)).toEqual({
      ok: true,
      value: { name: maxName, grade: 3 },
    });
  });

  it('31 ve üzeri karakterde hata döner', () => {
    expect(validateChildInput('a'.repeat(31), 1)).toEqual({
      ok: false,
      error: 'Ad en fazla 30 karakter olabilir.',
    });
  });

  it('Türkçe karakterli adları değiştirmeden kabul eder', () => {
    expect(validateChildInput('İğde Şükrü Çöğür Ömer', 3)).toEqual({
      ok: true,
      value: { name: 'İğde Şükrü Çöğür Ömer', grade: 3 },
    });
    expect(validateChildInput('Irmak', 1)).toEqual({
      ok: true,
      value: { name: 'Irmak', grade: 1 },
    });
  });

  it('sınıf 1, 2, 3 dışındaysa veya seçilmemişse reddeder', () => {
    const expected = { ok: false, error: 'Lütfen çocuğunuzun sınıfını seçin.' };
    expect(validateChildInput('Ela', null)).toEqual(expected);
    expect(validateChildInput('Ela', undefined)).toEqual(expected);
    expect(validateChildInput('Ela', 0)).toEqual(expected);
    expect(validateChildInput('Ela', 4)).toEqual(expected);
    expect(validateChildInput('Ela', 2.5)).toEqual(expected);
  });

  it('hem ad boş hem sınıf seçilmemişse önce ad hatasını döner', () => {
    expect(validateChildInput('   ', null)).toEqual({
      ok: false,
      error: 'Lütfen çocuğunuzun adını veya takma adını yazın.',
    });
  });
});
