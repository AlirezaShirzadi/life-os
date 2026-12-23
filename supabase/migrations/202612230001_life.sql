begin;
create table public.life_owner (
 singleton boolean primary key default true check(singleton),
 user_id uuid unique not null references auth.users(id)
);
alter table public.life_owner enable row level security;
revoke all on public.life_owner from public, anon, authenticated;
grant select on public.life_owner to authenticated;
create policy self on public.life_owner for select to authenticated using(user_id=auth.uid());

create table public.life_items(
 id uuid primary key,
 owner uuid not null default auth.uid() references public.life_owner(user_id),
 kind text not null check(kind in ('Task','Article','Command','Note','Settings')),
 title text not null check(length(trim(title)) between 1 and 200),
 body text not null default '',
 category text not null default '',
 day date not null,
 cadence text not null default 'Once' check(cadence in ('Once','Daily','Weekdays','Weekly','Monthly','Yearly')),
 priority text not null default 'Normal',
 favorite boolean not null default false,
 removed boolean not null default false,
 version integer not null default 1,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(owner,id)
);
create unique index settings_one on public.life_items(owner) where kind='Settings';
create index items_by_kind on public.life_items(owner,kind,day);
create table public.life_history(
 owner uuid not null default auth.uid(),
 item uuid not null,
 day date not null,
 done boolean not null,
 changed_at timestamptz not null default now(),
 id uuid primary key default gen_random_uuid(),
 foreign key(owner,item) references public.life_items(owner,id)
);
create index history_by_day on public.life_history(owner,item,day,changed_at);
alter table public.life_items enable row level security;
alter table public.life_history enable row level security;
revoke all on public.life_items,public.life_history from public,anon,authenticated;
grant select,insert,update on public.life_items to authenticated;
grant select,insert on public.life_history to authenticated;
create policy own_items on public.life_items to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
create policy own_history on public.life_history to authenticated using(owner=auth.uid()) with check(owner=auth.uid());
commit;
