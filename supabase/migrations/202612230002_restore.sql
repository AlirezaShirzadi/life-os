begin;
create function public.life_restore(payload jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists(select from public.life_owner where user_id=auth.uid()) then
    raise exception 'Owner required';
  end if;
  if exists(select from public.life_items) then
    raise exception 'Restore requires an empty workspace';
  end if;
  insert into public.life_items(id,kind,title,body,category,day,cadence,priority,favorite,removed,version,updated_at)
  select id,kind,title,body,category,day,cadence,priority,favorite,removed,version,updated_at
  from jsonb_populate_recordset(null::public.life_items,payload->'items');
  insert into public.life_history(id,item,day,done,changed_at)
  select id,item,day,done,changed_at
  from jsonb_populate_recordset(null::public.life_history,payload->'history');
end;
$$;
revoke all on function public.life_restore(jsonb) from public, anon;
grant execute on function public.life_restore(jsonb) to authenticated;
commit;
