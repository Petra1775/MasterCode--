-- Permanently delete the currently authenticated account.
-- The game_progress, quiz_attempts and game_runs user_id foreign keys
-- reference auth.users(id) with ON DELETE CASCADE.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth

as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication is required to delete an account.' using errcode = '28000';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
notify pgrst, 'reload schema';
