import { TOPIC_INFO } from '../topicInfo';
import { SKILLS } from '../types';

describe('TOPIC_INFO', () => {
  it('tüm 29 beceri için kural ve açıklama içerir', () => {
    expect(Object.keys(TOPIC_INFO).sort()).toEqual([...SKILLS].sort());
  });

  it('her konu için kural boş değil, en fazla 40 karakter ve nokta ile bitmiyor', () => {
    for (const skill of SKILLS) {
      const { rule } = TOPIC_INFO[skill];
      expect(rule.trim().length).toBeGreaterThan(0);
      expect(rule.length).toBeLessThanOrEqual(40);
      expect(rule.endsWith('.')).toBe(false);
    }
  });

  it('her konu için açıklama boş değil ve en fazla 140 karakter', () => {
    for (const skill of SKILLS) {
      const { description } = TOPIC_INFO[skill];
      expect(description.trim().length).toBeGreaterThan(0);
      expect(description.length).toBeLessThanOrEqual(140);
    }
  });
});
