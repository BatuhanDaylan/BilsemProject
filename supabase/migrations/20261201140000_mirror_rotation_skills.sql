-- Yeni beceriler: ayna simetrisi (mirror) ve zihinsel döndürme (rotation).
-- Beceri listesi CHECK kısıtında tutulduğu için iki tabloda da genişletilir.
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation'));

alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation'));
