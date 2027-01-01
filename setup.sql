create table public.members(user_id uuid primary key references auth.users on delete cascade, role text unique check(role in('mommy','sonny')));
create table public.memories(id uuid primary key default gen_random_uuid(), title text, caption text, date date, place text, loc int not null, path text, type text not null, sort bigint default 0, created_at timestamptz default now());
create function public.is_member() returns boolean language sql security definer set search_path='' as $$ select exists(select 1 from public.members where user_id=auth.uid()) $$;
create function public.is_mommy() returns boolean language sql security definer set search_path='' as $$ select exists(select 1 from public.members where user_id=auth.uid() and role='mommy') $$;
alter table public.members enable row level security;
alter table public.memories enable row level security;
create policy own on public.members for select to authenticated using(user_id=auth.uid());
create policy view_m on public.memories for select to authenticated using(public.is_member());
create policy admin_m on public.memories for all to authenticated using(public.is_mommy()) with check(public.is_mommy());
insert into storage.buckets(id,name,public) values('memories','memories',false);
create policy f_view on storage.objects for select to authenticated using(bucket_id='memories' and public.is_member());
create policy f_add on storage.objects for insert to authenticated with check(bucket_id='memories' and public.is_mommy());
create policy f_del on storage.objects for delete to authenticated using(bucket_id='memories' and public.is_mommy());
create policy rt_read on realtime.messages for select to authenticated using(public.is_member() and realtime.topic()='world');
create policy rt_send on realtime.messages for insert to authenticated with check(public.is_member() and realtime.topic()='world');

-- RUN THIS PART AFTER creating the two users (change the two emails):
-- insert into public.members select id,'mommy' from auth.users where email='MOMMY_EMAIL';
-- insert into public.members select id,'sonny' from auth.users where email='SONNY_EMAIL';
