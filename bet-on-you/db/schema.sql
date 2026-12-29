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
  listed boolean not null default true,
  updated_at timestamptz not null default now()
);

-- A goal is backed one stage at a time. The newest row is the one that's on now.
create table if not exists stages (
  id bigint generated always as identity primary key,
  user_id uuid not null references users on delete cascade,
  n int not null,
  target text not null,
  starts_on date not null,
  due_on date not null,
  paused boolean not null default false,
  claim_proof text,
  claim_on date,
  -- Only set when there's money to check for. The code goes in their photo, and the key is the scrambled half of the admin's link.
  claim_code text,
  claim_key text unique,
  -- Null while it waits, then the admin's yes or no.
  claim_ok boolean,
  claim_note text
);
create index if not exists stages_user on stages (user_id, id desc);

-- Practice money while the app is tested. No payment is ever taken for a row here.
create table if not exists practice_pledges (
  id bigint generated always as identity primary key,
  backer_id uuid not null references users on delete cascade,
  stage_id bigint not null references stages on delete cascade,
  pence bigint not null check (pence between 200 and 99999900),
  created_at timestamptz not null default now()
);
create index if not exists pledges_stage on practice_pledges (stage_id);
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
