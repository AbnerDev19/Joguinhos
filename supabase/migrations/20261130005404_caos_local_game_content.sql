create table caos_private.local_game_content (
  game_id text not null,
  category text not null,
  position integer not null check (position > 0),
  item jsonb not null,
  primary key (game_id, category, position)
);

alter table caos_private.local_game_content enable row level security;
revoke all on table caos_private.local_game_content from public, anon, authenticated;
grant select, insert, update, delete on caos_private.local_game_content to service_role;
comment on table caos_private.local_game_content is
  'CAOS local content exported from the same catalog bundled in the offline app.';
