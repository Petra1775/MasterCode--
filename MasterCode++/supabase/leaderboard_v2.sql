-- Leaderboard v2: one persistent best finished run per account. Safe to re-run.
-- Week mode is calendar by default (Malaysia Monday 00:00 to next Monday 00:00).
-- Change v_week_mode to 'rolling' in both period-aware functions for a rolling last 7 days.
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
-- Keep one active row per account when upgrading an older database with stale duplicates.
with active_duplicates as (
  select id,row_number() over(partition by user_id order by started_at desc,id desc) as sequence
  from public.game_runs where status='active'
)
update public.game_runs run set status='abandoned'
from active_duplicates duplicate where run.id=duplicate.id and duplicate.sequence>1;
create unique index if not exists game_runs_one_active_per_user on public.game_runs(user_id) where status='active';
create index if not exists game_runs_finished_seconds on public.game_runs(active_seconds, finished_at) where status='finished';
alter table public.game_runs enable row level security;
drop policy if exists "Players can read their own runs" on public.game_runs;
create policy "Players can read their own runs" on public.game_runs for select to authenticated using (auth.uid()=user_id);
revoke all on table public.game_runs from public, anon, authenticated;
grant select on table public.game_runs to authenticated;
revoke all on sequence public.game_runs_id_seq from public, anon, authenticated;

create or replace function public.start_run(p_name text) returns bigint
language plpgsql security definer set search_path=public as $$
declare v_user_id uuid:=auth.uid(); v_run_id bigint;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text,0));
  update public.game_runs set status='abandoned' where user_id=v_user_id and status='active';
  insert into public.game_runs(user_id,display_name) values(v_user_id,coalesce(nullif(left(btrim(p_name),24),''),'Player')) returning id into v_run_id;
  return v_run_id;
end $$;

create or replace function public.run_heartbeat() returns integer
language plpgsql security definer set search_path=public as $$
declare v_user_id uuid:=auth.uid(); v_now timestamptz:=now(); v_seconds integer;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  update public.game_runs run set active_seconds=run.active_seconds+case when v_now-run.last_heartbeat<=interval '90 seconds' then floor(extract(epoch from(v_now-run.last_heartbeat)))::integer else 0 end,last_heartbeat=v_now
  where run.user_id=v_user_id and run.status='active' returning run.active_seconds into v_seconds;
  return v_seconds;
end $$;

create or replace function public.finish_run(p_xp integer,p_coins integer,p_hearts integer)
returns table(out_rank bigint,out_seconds integer)
language plpgsql security definer set search_path=public as $$
declare v_user_id uuid:=auth.uid(); v_run public.game_runs%rowtype; v_min_seconds integer:=180; -- use 20 temporarily in a test project
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  perform public.run_heartbeat();
  select run.* into v_run from public.game_runs run where run.user_id=v_user_id and run.status='active' for update;
  if found then
    if v_run.active_seconds<v_min_seconds then raise exception 'run too short'; end if;
    update public.game_runs run set status='finished',finished_at=now(),xp=p_xp,coins=p_coins,hearts_left=p_hearts where run.id=v_run.id;
  else
    -- A retry after a successful but unanswered request returns the stored best.
    select run.* into v_run from public.game_runs run where run.user_id=v_user_id and run.status='finished' order by run.active_seconds,run.finished_at,run.id limit 1;
    if not found then raise exception 'no active run'; end if;
  end if;
  with best as (
    select distinct on(run.user_id) run.user_id,run.active_seconds,run.finished_at,run.id
    from public.game_runs run where run.status='finished'
    order by run.user_id,run.active_seconds,run.finished_at,run.id
  ), ranked as (
    select row_number() over(order by active_seconds,finished_at,user_id)::bigint rank_value,user_id,active_seconds from best
  ) select ranked.rank_value,ranked.active_seconds into out_rank,out_seconds from ranked where ranked.user_id=v_user_id;
  return next;
end $$;

-- Return type changed in v2; drop/recreate is required by PostgreSQL and remains idempotent.
drop function if exists public.get_leaderboard(integer,text);
create or replace function public.get_leaderboard(p_limit integer default 20,p_period text default 'all')
returns table(out_rank bigint,out_name text,out_seconds integer,out_hearts integer,out_xp integer,out_finished_at timestamptz,out_is_me boolean,out_total bigint)
language plpgsql security definer set search_path=public as $$
declare
  v_week_mode constant text:='calendar'; -- 'rolling' means the preceding 7*24 hours.
  v_week_start timestamptz; v_week_end timestamptz; v_limit integer:=least(greatest(coalesce(p_limit,20),1),20);
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_period not in('all','week') then raise exception 'invalid leaderboard period'; end if;
  if p_period='week' then
    if v_week_mode='rolling' then v_week_start:=now()-interval '7 days'; v_week_end:=now();
    else v_week_start:=date_trunc('week',now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur'; v_week_end:=v_week_start+interval '7 days'; end if;
  end if;
  return query with best as (
    select distinct on(run.user_id) run.user_id,run.display_name,run.active_seconds,run.hearts_left,run.xp,run.finished_at,run.id
    from public.game_runs run where run.status='finished' and (p_period='all' or (run.finished_at>=v_week_start and run.finished_at<v_week_end))
    order by run.user_id,run.active_seconds,run.finished_at,run.id
  ), ranked as (
    select row_number() over(order by best.active_seconds,best.finished_at,best.user_id)::bigint rank_value,best.*,count(*) over()::bigint total_count from best
  )
  select ranked.rank_value,ranked.display_name,ranked.active_seconds,ranked.hearts_left,ranked.xp,ranked.finished_at,ranked.user_id=auth.uid(),ranked.total_count
  from ranked order by ranked.rank_value limit v_limit;
end $$;

create or replace function public.get_my_rank(p_period text default 'all')
returns table(out_rank bigint,out_seconds integer,out_total bigint)
language plpgsql security definer set search_path=public as $$
declare
  v_user_id uuid:=auth.uid(); v_week_mode constant text:='calendar'; -- keep this aligned with get_leaderboard
  v_week_start timestamptz; v_week_end timestamptz;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  if p_period not in('all','week') then raise exception 'invalid leaderboard period'; end if;
  if p_period='week' then
    if v_week_mode='rolling' then v_week_start:=now()-interval '7 days';v_week_end:=now();
    else v_week_start:=date_trunc('week',now() at time zone 'Asia/Kuala_Lumpur') at time zone 'Asia/Kuala_Lumpur';v_week_end:=v_week_start+interval '7 days';end if;
  end if;
  return query with best as (
    select distinct on(run.user_id) run.user_id,run.active_seconds,run.finished_at,run.id
    from public.game_runs run where run.status='finished' and (p_period='all' or (run.finished_at>=v_week_start and run.finished_at<v_week_end))
    order by run.user_id,run.active_seconds,run.finished_at,run.id
  ), ranked as (
    select row_number() over(order by best.active_seconds,best.finished_at,best.user_id)::bigint rank_value,best.user_id,best.active_seconds,count(*) over()::bigint total_count from best
  ) select ranked.rank_value,ranked.active_seconds,ranked.total_count from ranked where ranked.user_id=v_user_id;
end $$;

create or replace function public.get_top3() returns table(out_rank bigint,out_name text,out_seconds integer,out_hearts integer)
language sql stable security definer set search_path=public as $$
  with best as (
    select distinct on(run.user_id) run.user_id,run.display_name,run.active_seconds,run.hearts_left,run.finished_at,run.id
    from public.game_runs run where run.status='finished' order by run.user_id,run.active_seconds,run.finished_at,run.id
  ), ranked as (
    select row_number() over(order by best.active_seconds,best.finished_at,best.user_id)::bigint rank_value,best.* from best
  ) select ranked.rank_value,ranked.display_name,ranked.active_seconds,ranked.hearts_left from ranked order by ranked.rank_value limit 3;
$$;

revoke all on function public.start_run(text) from public,anon;
revoke all on function public.run_heartbeat() from public,anon;
revoke all on function public.finish_run(integer,integer,integer) from public,anon;
revoke all on function public.get_leaderboard(integer,text) from public,anon;
revoke all on function public.get_my_rank(text) from public,anon;
revoke all on function public.get_top3() from public;
grant execute on function public.start_run(text) to authenticated;
grant execute on function public.run_heartbeat() to authenticated;
grant execute on function public.finish_run(integer,integer,integer) to authenticated;
grant execute on function public.get_leaderboard(integer,text) to authenticated;
grant execute on function public.get_my_rank(text) to authenticated;
grant execute on function public.get_top3() to anon,authenticated;

-- Verification: compare the app's two public periods, each capped at 20.
-- select * from public.get_leaderboard(20,'all');
-- select * from public.get_leaderboard(20,'week');
-- select * from public.get_my_rank('all');
-- select * from public.get_my_rank('week');
notify pgrst,'reload schema';
