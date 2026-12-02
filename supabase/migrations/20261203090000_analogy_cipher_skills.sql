-- Yeni prosedürel beceriler (BilsemArastirma P0): görsel benzeşim ve şifreleme.
-- Sözel bankası (questions) etkilenmez; yalnızca cevap günlüğü ve beceri istatistikleri.
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher'));
alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher'));
