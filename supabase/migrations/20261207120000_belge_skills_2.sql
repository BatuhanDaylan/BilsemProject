-- Belgeler ve BilsemArastirma'dan kalan türler: ilişkilendirme, görsel tamamlama, yapboz, gizli şifre, şekil sayma,
-- figürsel eşitlik, kağıt katlama (DECISIONS.md #5 kategorileri). Yalnızca cevap günlüğü ve beceri istatistikleri.
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold'));
alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold'));
