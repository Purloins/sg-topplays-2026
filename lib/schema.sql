create table if not exists plays (
  id          text primary key,
  user_id     integer not null,
  username    text not null,
  pp          double precision not null,
  accuracy    double precision not null,
  grade       text not null,
  misses      integer,
  max_combo   integer,
  mods        text[] not null,
  rate        double precision,
  ended_at    timestamptz not null,
  year        integer not null,
  beatmap_id  integer not null,
  set_id      integer not null,
  artist      text not null,
  title       text not null,
  version     text not null,
  creator     text not null,
  map_plays   integer not null,
  heat        integer not null,
  hidden      boolean not null default false,
  updated_at  timestamptz not null default now()
);
-- For databases made before combo was added.
alter table plays add column if not exists max_combo integer;
create index if not exists plays_pp on plays (year, pp desc);
create index if not exists plays_heat on plays (year, heat desc);
create index if not exists plays_date on plays (year, ended_at desc);

-- The primary key is what limits each osu! account to one vote a year.
create table if not exists votes (
  year        integer not null,
  voter_id    integer not null,
  voter_name  text not null,
  country     text,
  play_id     text not null references plays (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (year, voter_id)
);
create index if not exists votes_play on votes (play_id);
