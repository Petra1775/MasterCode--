-- Backfill finished legacy adventures that were saved in game_progress.
-- Preview these candidates first. active_seconds is estimated from the saved run timestamps.
with candidates as (
  select
    gp.user_id,
    coalesce(nullif(left(btrim(gp.progress->>'username'), 24), ''), 'Player') as display_name,
    nullif(gp.progress->>'startedAt', '')::timestamptz as started_at,
    nullif(gp.progress->>'completedAt', '')::timestamptz as finished_at,
    coalesce(nullif(gp.progress->>'xp', '')::integer, 0) as xp,
    coalesce(nullif(gp.progress->>'coins', '')::integer, 0) as coins,
    coalesce(nullif(gp.progress->>'hearts', '')::integer, 0) as hearts_left
  from public.game_progress as gp
  where gp.progress->>'gameComplete' = 'true'
    and nullif(gp.progress->>'startedAt', '') is not null
    and nullif(gp.progress->>'completedAt', '') is not null
)
select
  candidates.user_id,
  candidates.display_name,
  candidates.started_at,
  candidates.finished_at,
  greatest(0, floor(extract(epoch from (candidates.finished_at - candidates.started_at)))::integer) as estimated_active_seconds,
  candidates.xp,
  candidates.coins,
  candidates.hearts_left
from candidates
where candidates.finished_at >= candidates.started_at
  and not exists (
    select 1 from public.game_runs as run
    where run.user_id = candidates.user_id and run.status = 'finished'
  )
order by candidates.finished_at;

-- Insert the previewed legacy records. This is safe to rerun: finished players are skipped.
with candidates as (
  select
    gp.user_id,
    coalesce(nullif(left(btrim(gp.progress->>'username'), 24), ''), 'Player') as display_name,
    nullif(gp.progress->>'startedAt', '')::timestamptz as started_at,
    nullif(gp.progress->>'completedAt', '')::timestamptz as finished_at,
    coalesce(nullif(gp.progress->>'xp', '')::integer, 0) as xp,
    coalesce(nullif(gp.progress->>'coins', '')::integer, 0) as coins,
    coalesce(nullif(gp.progress->>'hearts', '')::integer, 0) as hearts_left
  from public.game_progress as gp
  where gp.progress->>'gameComplete' = 'true'
    and nullif(gp.progress->>'startedAt', '') is not null
    and nullif(gp.progress->>'completedAt', '') is not null
)
insert into public.game_runs (
  user_id, display_name, status, started_at, last_heartbeat, active_seconds,
  finished_at, xp, coins, hearts_left
)
select
  candidates.user_id,
  candidates.display_name,
  'finished',
  candidates.started_at,
  candidates.finished_at,
  greatest(0, floor(extract(epoch from (candidates.finished_at - candidates.started_at)))::integer),
  candidates.finished_at,
  candidates.xp,
  candidates.coins,
  candidates.hearts_left
from candidates
where candidates.finished_at >= candidates.started_at
  and not exists (
    select 1 from public.game_runs as run
    where run.user_id = candidates.user_id and run.status = 'finished'
  );
