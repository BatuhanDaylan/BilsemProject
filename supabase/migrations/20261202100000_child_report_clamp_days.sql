-- Cross-review: p_days sınırsızdı → giriş yapmış biri dev bir generate_series tetikleyebilirdi. 1-90'a sıkıştır.
create or replace function public.child_report(cid uuid, p_days int default 7)
returns json
language sql stable security invoker set search_path = public as $$
  with params as (
    select least(greatest(coalesce(p_days, 7), 1), 90) as days,
           (now() at time zone 'Europe/Istanbul')::date as today
  ),
  mine as (
    select skill, difficulty, correct, (answered_at at time zone 'Europe/Istanbul') as local_at
    from public.answers
    where child_id = cid
  )
  select json_build_object(
    'skills', coalesce((
      select json_agg(s order by s.skill) from (
        select skill,
               count(*)::int as attempts,
               count(*) filter (where correct)::int as correct,
               count(*) filter (where local_at::date > p.today - p.days)::int as recent_attempts,
               count(*) filter (where correct and local_at::date > p.today - p.days)::int as recent_correct,
               round(avg(difficulty)::numeric, 1)::float as avg_difficulty
        from mine, params p
        group by skill
      ) s), '[]'::json),
    'daily', (
      select json_agg(json_build_object('day', g.day, 'attempts', coalesce(a.n, 0), 'correct', coalesce(a.c, 0))
                      order by g.day)
      from params p,
           generate_series(p.today - (p.days - 1), p.today, interval '1 day') as gs(ts),
           lateral (select gs.ts::date as day) g
      left join (
        select local_at::date as d, count(*)::int as n, count(*) filter (where correct)::int as c
        from mine group by 1
      ) a on a.d = g.day
    )
  );
$$;
