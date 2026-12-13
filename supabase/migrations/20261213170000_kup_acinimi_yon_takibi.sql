-- Yeni beceriler: küp açınımı (cubenet, Uzamsal) ve yön takibi (path, Bellek ve Kodlama).
-- Uygulama her cevapta tüm beceri satırlarını gönderdiği için bu migration yeni sürümden ÖNCE uygulanmalı.
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative', 'cubenet', 'path'));
alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative', 'cubenet', 'path'));
