import manifest from '../../../scripts/hazir-sorular/manifest.json';
import { CATEGORY_SKILLS } from '../categories';
import { parseReady } from '../ready';
import { VARIANTS } from '../variants';

// Supabase'e yüklenen hazır soruların kaynağı. Uygulama her satırı parseReady ile süzer: süzülen satır = kayıp soru.
const rows = manifest as unknown[];

test('her hazır soru uygulamanın doğrulamasından geçer', () => {
  const bad = rows.filter((r) => parseReady(r) === null).map((r) => (r as { id?: string }).id);
  expect(bad).toEqual([]);
});

test('kimlikler tekil, her soru tanımlı bir beceri tipine etiketli', () => {
  const ids = new Set<string>();
  for (const raw of rows) {
    const r = parseReady(raw)!;
    expect(ids.has(r.id)).toBe(false);
    ids.add(r.id);
    expect(`${r.skill}:${r.variant in VARIANTS[r.skill]}`).toBe(`${r.skill}:true`);
  }
});

test('beş konunun hepsinden hazır soru var (sözel/sayısal hariç)', () => {
  const skills = new Set(rows.map((r) => parseReady(r)!.skill as string));
  for (const cat of ['logic', 'perception', 'spatial', 'memory'] as const) {
    expect(CATEGORY_SKILLS[cat].some((s) => skills.has(s))).toBe(true);
  }
});
