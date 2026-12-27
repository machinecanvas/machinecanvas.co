-- Safe to run again. Everything about a person goes when their row in "users" does.
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  adult_confirmed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  -- Off the list while the owner looks into reports.
  hidden_at timestamptz
);

-- One waiting sign-in code per email. Only a scramble of the code is kept.
create table if not exists codes (
  email text primary key,
  hash text not null,
  name text not null,
  tries int not null default 0,
  expires_at timestamptz not null
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sessions_user on sessions (user_id);

create table if not exists goals (
  user_id uuid primary key references users on delete cascade,
  goal text not null,
  scares text not null,
  why text not null,
  proof text not null,
  help text not null,
  hat text,
  rung int not null,
  steps_done int not null,
  steps_left int not null,
  due_on date not null,
  paused boolean not null default false,
  claim_proof text,
  claim_on date,
  listed boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Practice money while the app is tested. No payment is ever taken for a row here.
create table if not exists practice_pledges (
  id bigint generated always as identity primary key,
  backer_id uuid not null references users on delete cascade,
  person_id uuid not null references users on delete cascade,
  pence bigint not null check (pence between 1 and 100000000),
  created_at timestamptz not null default now(),
  check (backer_id <> person_id)
);
create index if not exists pledges_person on practice_pledges (person_id);
create index if not exists pledges_backer on practice_pledges (backer_id);

create table if not exists blocks (
  blocker_id uuid not null references users on delete cascade,
  blocked_id uuid not null references users on delete cascade,
  primary key (blocker_id, blocked_id)
);
create index if not exists blocks_blocked on blocks (blocked_id);

create table if not exists reports (
  reporter_id uuid not null references users on delete cascade,
  person_id uuid not null references users on delete cascade,
  reason text not null,
  goal text not null,
  created_at timestamptz not null default now(),
  primary key (reporter_id, person_id)
);

-- Counts tries, so nobody can guess codes or flood an inbox. Keys are scrambled.
create table if not exists limits (
  key text primary key,
  count int not null,
  resets_at timestamptz not null
);
