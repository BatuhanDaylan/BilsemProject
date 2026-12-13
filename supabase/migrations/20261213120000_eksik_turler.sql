-- BİLSEM kapsam belgesindeki eksik türler (docs/bilsem-sinav-kapsami.md): kuşbakışı, konum hafızası, fark bulma,
-- biçim sabitliği, negatif şekil. Uygulama her cevapta profilin tüm beceri satırlarını gönderdiği için bu migration,
-- yeni becerileri içeren sürüm yayılmadan ÖNCE uygulanmalı (yoksa CHECK reddi kalıcı hata sayılıp kayıt düşer).
alter table public.skill_stats
  drop constraint skill_stats_skill_check,
  add constraint skill_stats_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative'));
alter table public.answers
  drop constraint answers_skill_check,
  add constraint answers_skill_check
    check (skill in ('pattern', 'matrix', 'number', 'memory', 'mirror', 'rotation', 'verbal', 'analogy', 'cipher',
           'subgrid', 'complete', 'odd', 'shadow', 'assemble', 'cubes',
           'relation', 'closure', 'puzzle', 'hidden', 'count', 'balance', 'fold',
           'topview', 'span', 'difference', 'constancy', 'negative'));
