-- Veli paneli raporu: sayılar cevap günlüğünden (tek doğru kaynak) hesaplanır; iki cihaz özet çakışmasından
-- etkilenmez. security invoker → answers RLS geçerli: başka velinin çocuğu için boş rapor döner.
-- Günler İstanbul saatine göre ve boş günler 0 ile üretilir (istemcide saat dilimi hesabı gerekmez).
create function public.child_report(cid uuid, p_days int default 7)
returns json
language sql stable security invoker set search_path = public as $$
  with mine as (
    select skill, difficulty, correct, (answered_at at time zone 'Europe/Istanbul') as local_at
    from public.answers
    where child_id = cid
  ),
  bounds as (
    select (now() at time zone 'Europe/Istanbul')::date as today
  )
  select json_build_object(
    'skills', coalesce((
      select json_agg(s order by s.skill) from (
        select skill,
               count(*)::int as attempts,
               count(*) filter (where correct)::int as correct,
               count(*) filter (where local_at::date > b.today - p_days)::int as recent_attempts,
               count(*) filter (where correct and local_at::date > b.today - p_days)::int as recent_correct,
               round(avg(difficulty)::numeric, 1)::float as avg_difficulty
        from mine, bounds b
        group by skill
      ) s), '[]'::json),
    'daily', (
      select json_agg(json_build_object('day', g.day, 'attempts', coalesce(a.n, 0), 'correct', coalesce(a.c, 0))
                      order by g.day)
      from bounds b,
           generate_series(b.today - (p_days - 1), b.today, interval '1 day') as gs(ts),
           lateral (select gs.ts::date as day) g
      left join (
        select local_at::date as d, count(*)::int as n, count(*) filter (where correct)::int as c
        from mine group by 1
      ) a on a.d = g.day
    )
  );
$$;

revoke execute on function public.child_report(uuid, int) from public, anon;
grant execute on function public.child_report(uuid, int) to authenticated;
