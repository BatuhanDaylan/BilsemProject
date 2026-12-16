import { contrastRatio } from '../contrast';

describe('contrastRatio (WCAG 2.x)', () => {
  it('siyah/beyaz en yüksek oran: 21', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });

  it('aynı renk: 1', () => {
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1);
  });

  it('sıra fark etmez (yazı/zemin yer değiştirse de aynı)', () => {
    expect(contrastRatio('#6A4BE0', '#FFFFFF')).toBeCloseTo(contrastRatio('#FFFFFF', '#6A4BE0'), 10);
  });

  it('AA sınırındaki bilinen gri: #767676 beyaz üstünde ≈ 4.54', () => {
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 1);
  });

  it('küçük harfli hex kabul edilir', () => {
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 1);
  });
});
