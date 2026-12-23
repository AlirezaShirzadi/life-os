begin;
alter table public.life_items add column calendar text not null default 'gregory' check(calendar in ('gregory','persian'));
alter table public.life_items add column language text not null default 'en' check(language in ('fa','en'));
-- Only a project administrator can create a confirmed account. Run after disabling signups.
create function public.life_bind_owner() returns trigger language plpgsql
security definer set search_path='' as $$
begin
 if lower(new.email)='alirezashirzadi@lifeos.example.com' and new.email_confirmed_at is not null then
   insert into public.life_owner(user_id) values(new.id) on conflict do nothing;
 end if;
 return new;
end;
$$;
revoke execute on function public.life_bind_owner() from public,anon,authenticated;
create trigger life_bind_owner after insert or update of email_confirmed_at on auth.users
for each row execute function public.life_bind_owner();
commit;
begin;
create or replace function public.life_restore(payload jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists(select from public.life_owner where user_id=auth.uid()) then
    raise exception 'Owner required';
  end if;
  if exists(select from public.life_items) then
    raise exception 'Restore requires an empty workspace';
  end if;
  insert into public.life_items(id,kind,title,body,category,day,cadence,priority,favorite,removed,version,updated_at,calendar,language)
  select id,kind,title,body,category,day,cadence,priority,favorite,removed,version,updated_at,coalesce(calendar,'gregory'),coalesce(language,'en')
  from jsonb_populate_recordset(null::public.life_items,payload->'items');
  insert into public.life_history(id,item,day,done,changed_at)
  select id,item,day,done,changed_at
  from jsonb_populate_recordset(null::public.life_history,payload->'history');
end;
$$;
revoke all on function public.life_restore(jsonb) from public, anon;
grant execute on function public.life_restore(jsonb) to authenticated;
commit;
