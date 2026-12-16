import { orientationPolicy } from '../orientation';

describe('orientationPolicy', () => {
  it('iOS ve Android telefonlarda dikey kilidi seçer', () => {
    expect(orientationPolicy('ios', 'phone')).toBe('portrait');
    expect(orientationPolicy('android', 'phone')).toBe('portrait');
  });

  it('tabletlerde hem dikey hem yatayı serbest bırakır', () => {
    expect(orientationPolicy('ios', 'tablet')).toBe('free');
    expect(orientationPolicy('android', 'tablet')).toBe('free');
  });

  it('bilinmeyen/masaüstü cihazlarda ve webde serbest bırakır', () => {
    expect(orientationPolicy('ios', 'other')).toBe('free');
    expect(orientationPolicy('web', 'phone')).toBe('free');
    expect(orientationPolicy('web', 'tablet')).toBe('free');
  });
});
