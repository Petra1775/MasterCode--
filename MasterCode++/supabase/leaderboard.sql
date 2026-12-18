-- Fastest Finishers leaderboard. Apply this standalone after the existing account-progress schema.
create table if not exists public.game_runs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  status text not null default 'active' check (status in ('active', 'finished', 'abandoned')),
  started_at timestamptz not null default now(),
  last_heartbeat timestamptz not null default now(),
  active_seconds integer not null default 0,
  finished_at timestamptz,
  xp integer,
  coins integer,
  hearts_left integer
);
create unique index if not exists game_runs_one_active_per_user on public.game_runs (user_id) where status = 'active';
create index if not exists game_runs_finished_seconds on public.game_runs (active_seconds) where status = 'finished';

alter table public.game_runs enable row level security;
drop policy if exists "Players can read their own runs" on public.game_runs;
create policy "Players can read their own runs" on public.game_runs for select to authenticated using (auth.uid() = user_id);
revoke all on table public.game_runs from public, anon, authenticated;
grant select on table public.game_runs to authenticated;
revoke all on sequence public.game_runs_id_seq from public, anon, authenticated;

create or replace function public.start_run(p_name text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_user_id uuid := auth.uid(); v_run_id bigint;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text, 0));
  update public.game_runs set status = 'abandoned' where user_id = v_user_id and status = 'active';
  insert into public.game_runs (user_id, display_name) values (v_user_id, coalesce(nullif(left(btrim(p_name), 24), ''), 'Player')) returning id into v_run_id;
  return v_run_id;
end;
$$;

create or replace function public.run_heartbeat() returns integer
language plpgsql security definer set search_path = public as $$
declare v_user_id uuid := auth.uid(); v_now timestamptz := now(); v_seconds integer;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  update public.game_runs as run set
    active_seconds = run.active_seconds + case when v_now - run.last_heartbeat <= interval '90 seconds' then floor(extract(epoch from (v_now - run.last_heartbeat)))::integer else 0 end,
    last_heartbeat = v_now
  where run.user_id = v_user_id and run.status = 'active'
  returning run.active_seconds into v_seconds;
  return v_seconds;
end;
$$;

create or replace function public.finish_run(p_xp integer, p_coins integer, p_hearts integer)
returns table(out_rank bigint, out_seconds integer)
language plpgsql security definer set search_path = public as $$
declare v_user_id uuid := auth.uid(); v_run public.game_runs%rowtype; v_min_seconds integer := 180; -- set to 20 while testing
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  perform public.run_heartbeat();
  select run.* into v_run from public.game_runs as run where run.user_id = v_user_id and run.status = 'active' for update;
  if not found then raise exception 'no active run'; end if;
  if v_run.active_seconds < v_min_seconds then raise exception 'run too short'; end if;
  update public.game_runs as run set status = 'finished', finished_at = now(), xp = p_xp, coins = p_coins, hearts_left = p_hearts where run.id = v_run.id;
  select 1 + count(*)::bigint into out_rank from (
    select distinct on (finished.user_id) finished.active_seconds from public.game_runs as finished
    where finished.status = 'finished' order by finished.user_id, finished.active_seconds, finished.finished_at
  ) as best where best.active_seconds < v_run.active_seconds;
  out_seconds := v_run.active_seconds;
  return next;
end;
$$;

create or replace function public.get_leaderboard(p_limit integer default 20, p_period text default 'all')
returns table(out_rank bigint, out_name text, out_seconds integer, out_hearts integer, out_xp integer, out_finished_at timestamptz, out_is_me boolean)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_period is null or p_period not in ('all', 'week') then raise exception 'invalid leaderboard period'; end if;
  return query with best as (
    select distinct on (run.user_id) run.user_id, run.display_name, run.active_seconds, run.hearts_left, run.xp, run.finished_at
    from public.game_runs as run where run.status = 'finished' and (p_period = 'all' or run.finished_at >= now() - interval '7 days')
    order by run.user_id, run.active_seconds asc, run.finished_at asc
  ), ranked as (
    select row_number() over (order by best.active_seconds, best.finished_at)::bigint as rank_value, best.* from best
  )
  select ranked.rank_value, ranked.display_name, ranked.active_seconds, ranked.hearts_left, ranked.xp, ranked.finished_at, ranked.user_id = auth.uid()
  from ranked order by ranked.rank_value limit least(greatest(coalesce(p_limit, 20), 1), 100);
end;
$$;

create or replace function public.get_my_rank(p_period text default 'all')
returns table(out_rank bigint, out_seconds integer, out_total bigint)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_period is null or p_period not in ('all', 'week') then raise exception 'invalid leaderboard period'; end if;
  return query with best as (
    select distinct on (run.user_id) run.user_id, run.active_seconds, run.finished_at from public.game_runs as run
    where run.status = 'finished' and (p_period = 'all' or run.finished_at >= now() - interval '7 days')
    order by run.user_id, run.active_seconds asc, run.finished_at asc
  ), ranked as (
    select row_number() over (order by best.active_seconds, best.finished_at)::bigint as rank_value, best.user_id, best.active_seconds, count(*) over ()::bigint as total_count from best
  )
  select ranked.rank_value, ranked.active_seconds, ranked.total_count from ranked where ranked.user_id = auth.uid();
end;
$$;

-- Anonymous visitors can see only these three results. RLS on game_runs stays enabled; anon has no table access.
create or replace function public.get_top3() returns table(out_rank bigint, out_name text, out_seconds integer, out_hearts integer)
language plpgsql security definer set search_path = public as $$
declare
  v_mask_names boolean := false; -- Enable to return the first three characters (or first character for shorter names) plus ***.
begin
  return query with best as (
    select distinct on (run.user_id) run.user_id, run.display_name, run.active_seconds, run.hearts_left, run.finished_at
    from public.game_runs as run where run.status = 'finished'
    order by run.user_id, run.active_seconds asc, run.finished_at asc
  ), ranked as (
    select row_number() over (order by best.active_seconds, best.finished_at)::bigint as rank_value, best.* from best
  )
  select ranked.rank_value,
    case when v_mask_names then case when char_length(ranked.display_name) < 4 then left(ranked.display_name, 1) || '***' else left(ranked.display_name, 3) || '***' end else ranked.display_name end,
    ranked.active_seconds, ranked.hearts_left
  from ranked order by ranked.rank_value limit 3;
end;
$$;

revoke all on function public.start_run(text) from public, anon;
revoke all on function public.run_heartbeat() from public, anon;
revoke all on function public.finish_run(integer, integer, integer) from public, anon;
revoke all on function public.get_leaderboard(integer, text) from public, anon;
revoke all on function public.get_my_rank(text) from public, anon;
revoke all on function public.get_top3() from public;
grant execute on function public.start_run(text) to authenticated;
grant execute on function public.run_heartbeat() to authenticated;
grant execute on function public.finish_run(integer, integer, integer) to authenticated;
grant execute on function public.get_leaderboard(integer, text) to authenticated;
grant execute on function public.get_my_rank(text) to authenticated;
grant execute on function public.get_top3() to anon, authenticated;

-- Admin maintenance snippets (run manually when needed):
-- Clear finished entries: delete from public.game_runs where status = 'finished';
-- Remove one player's entries: delete from public.game_runs where user_id = '00000000-0000-0000-0000-000000000000';

notify pgrst, 'reload schema';
