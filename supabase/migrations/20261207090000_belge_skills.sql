-- Taranmış belgelerden gelen 6 yeni prosedürel beceri (docs/soru-katalogu.md): desen tarama, kareyi tamamla,
-- farklı olanı bul, gölge eşleştirme, parçaları birleştir, küp sayma. Yalnızca cevap günlüğü ve beceri istatistikleri.
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes'));
alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes'));
