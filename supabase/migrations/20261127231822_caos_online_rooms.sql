create table public.caos_online_rooms (
  code text primary key check (code ~ '^[A-Z0-9]{6}$'),
  revision integer not null default 0 check (revision >= 0),
  expires_at timestamptz not null,
  state jsonb not null check (jsonb_typeof(state) = 'object')
);

alter table public.caos_online_rooms enable row level security;
revoke all on table public.caos_online_rooms from public, anon, authenticated;
grant select, insert, update, delete on table public.caos_online_rooms to service_role;

comment on table public.caos_online_rooms is
  'Exclusive to the CAOS Sintonia Edge Function. Contains private match state and hashes of room credentials.';

alter table public.caos_online_rooms
  add column created_at timestamptz not null default now();

create index caos_online_rooms_expiry_idx on public.caos_online_rooms (expires_at);

create schema if not exists caos_private;

create function caos_private.limit_room_creation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(1734822948, 736618006);
  delete from public.caos_online_rooms where expires_at <= now();
  if (select count(*) from public.caos_online_rooms) >= 300
     or (select count(*) from public.caos_online_rooms where created_at > now() - interval '1 minute') >= 45 then
    raise exception 'CAOS room creation limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function caos_private.limit_room_creation() from public, anon, authenticated;
grant usage on schema caos_private to service_role;
grant execute on function caos_private.limit_room_creation() to service_role;

create trigger caos_online_limit_room
  before insert on public.caos_online_rooms
  for each row execute function caos_private.limit_room_creation();
