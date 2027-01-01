-- Public, read-only landing-page view of player progress.
-- Only a safe display name and the current mission position are returned.
create or replace function public.public_player_progress(page_no integer default 1)
returns table(username text, stopped_at text, step_no integer)
language sql
stable
security definer
set search_path = ''
as $function$
  with source_rows as (
    select
      coalesce(
        nullif(pg_catalog.btrim(gp.progress ->> 'username'), ''),
        nullif(pg_catalog.btrim(u.raw_user_meta_data ->> 'username'), '')
      ) as candidate_name,
      gp.progress,
      (gp.user_id is not null) as has_progress,
      u.id as stable_sort_key
    from auth.users as u
    left join public.game_progress as gp on gp.user_id = u.id
  ),
  named_rows as (
    select
      case
        when candidate_name is null or pg_catalog.strpos(candidate_name, '@') > 0 then 'Player'
        else candidate_name
      end as safe_username,
      has_progress,
      coalesce(progress -> 'completed', '[]'::jsonb) as completed,
      stable_sort_key
    from source_rows
  ),
  progress_rows as (
    select
      safe_username,
      stable_sort_key,
      case
        when not has_progress then 'Never played'
        when not (completed ? 'pakYong') then 'Step 1: Pak Yong''s quiz'
        when not (completed ? 'bunga') then 'Step 2: Tok Wak''s Garden quiz'
        when not (completed ? 'kijang') then 'Step 3: Buy a Kijang'
        when not (completed ? 'ayutthaya') then 'Step 4: Travel to Ayutthaya'
        when not (completed ? 'tribute') then 'Step 5: Meet King Narai'
        when not (completed ? 'rescue') then 'Step 6: Coding challenge / rescue the princess'
        when not (completed ? 'melurGiven') then 'Step 7: Give the Bunga Melur'
        else 'Finished'
      end as current_stop,
      case
        when not has_progress then 0
        when not (completed ? 'pakYong') then 1
        when not (completed ? 'bunga') then 2
        when not (completed ? 'kijang') then 3
        when not (completed ? 'ayutthaya') then 4
        when not (completed ? 'tribute') then 5
        when not (completed ? 'rescue') then 6
        when not (completed ? 'melurGiven') then 7
        else 8
      end as current_step
    from named_rows
  )
  select safe_username, current_stop, current_step
  from progress_rows
  order by safe_username asc, stable_sort_key asc
  limit 20
  offset ((greatest(coalesce($1, 1), 1) - 1) * 20);
$function$;

comment on function public.public_player_progress(integer) is
  'Public read-only list of safe usernames and mission progress. Does not expose account identifiers or private account fields.';

revoke all on function public.public_player_progress(integer) from public;
grant execute on function public.public_player_progress(integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- Verification (run as the project owner in the Supabase SQL Editor):
-- 1. Returns up to 20 players for the first page:
--    select * from public.public_player_progress(1);
-- 2. Safe-name privacy check; expected result is 0:
--    select count(*) from public.public_player_progress(1) as t where t::text like '%@%';
-- 3. Confirm the only output columns and their types:
--    select pg_catalog.pg_get_function_result('public.public_player_progress(integer)'::pg_catalog.regprocedure)
--      = 'TABLE(username text, stopped_at text, step_no integer)' as output_columns_are_expected;
-- 4. Check access as both public roles (each SELECT must succeed):
--    begin; set local role anon; select * from public.public_player_progress(1); rollback;
--    begin; set local role authenticated; select * from public.public_player_progress(1); rollback;
