-- Roga Wellness · Organizador de eventos
-- Tudo fica no schema "roga" (isolado do resto do projeto). Tabelas, segurança (RLS: só e-mails da
-- tabela roga.members) e tempo real. Depois de rodar: Settings → API → Exposed schemas → adicionar "roga".

create schema if not exists roga;
grant usage on schema roga to anon, authenticated, service_role;

create extension if not exists pgcrypto;

create or replace function roga.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- equipe ----------
create table if not exists roga.members (
  id text primary key default gen_random_uuid()::text,
  email text not null unique,
  name text not null,
  role text not null default 'editor' check (role in ('admin','editor','leitor')),
  position double precision default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create or replace function roga.member_role() returns text language sql stable security definer set search_path = roga as $$
  select role from roga.members where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) limit 1
$$;
create or replace function roga.is_member() returns boolean language sql stable as $$ select roga.member_role() is not null $$;
create or replace function roga.can_edit() returns boolean language sql stable as $$ select roga.member_role() in ('admin','editor') $$;

-- ---------- edições ----------
create table if not exists roga.events (
  id text primary key default gen_random_uuid()::text,
  name text not null, edition text not null, date date, start_time text, end_time text, venue text,
  capacity integer, ticket_goal numeric, status text not null default 'planejamento' check (status in ('planejamento','ativo','encerrado')),
  notes text, position double precision default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.pipeline_stages (
  id text primary key default gen_random_uuid()::text,
  type text not null check (type in ('influenciador','patrocinador','professor','convidado')),
  name text not null, color text not null default 'neutral', is_won boolean default false, is_lost boolean default false,
  ghl_pipeline_id text, ghl_stage_id text, position double precision default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.feedbacks (
  id text primary key default gen_random_uuid()::text,
  edition text not null, area text not null, kind text not null default 'erro' check (kind in ('erro','acerto','sugestao')),
  severity text not null default 'media', description text not null, action text, source text,
  status text not null default 'aberto' check (status in ('aberto','enderecado','descartado')),
  addressed_event_id text references roga.events(id) on delete set null,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.blocks (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  name text not null, color text default 'neutral', owner text, description text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.people (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  type text not null check (type in ('influenciador','patrocinador','professor','convidado')),
  name text not null, handle text, company text, email text, phone text,
  stage_id text references roga.pipeline_stages(id) on delete set null,
  value numeric, followers integer, modality text, quota text, owner text, notes text,
  ghl_contact_id text, ghl_opportunity_id text, ghl_synced_at timestamptz,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists people_ghl_opp on roga.people(ghl_opportunity_id);

create table if not exists roga.checklist_items (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  block_id text not null references roga.blocks(id) on delete cascade,
  title text not null, owner text, due_date date,
  status text not null default 'todo' check (status in ('todo','doing','done','blocked')),
  priority text not null default 'media', phase text not null default 'pre', notes text,
  feedback_id text references roga.feedbacks(id) on delete set null,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.ab_items (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  moment text not null, item text not null, supplier text, quantity numeric, unit text, unit_cost numeric,
  serve_time text, location text, dietary text, status text not null default 'cotando', owner text,
  sponsor_id text references roga.people(id) on delete set null, notes text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.activations (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  sponsor_id text references roga.people(id) on delete set null,
  title text not null, what_we_do text, location text, start_time text, end_time text,
  deliverables text, materials text, kpi text, owner text, status text not null default 'ideia', notes text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.run_of_show (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  start_time text not null default '', end_time text, title text not null, location text,
  kind text not null default 'aula', owner text, team text, description text,
  person_id text references roga.people(id) on delete set null, status text not null default 'planejado',
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.contents (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  phase text not null default 'pre', date date, time text, channel text not null, format text, title text not null,
  description text, owner text, person_id text references roga.people(id) on delete set null,
  status text not null default 'ideia', link text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists roga.deliverables (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references roga.events(id) on delete cascade,
  person_id text references roga.people(id) on delete cascade,
  title text not null, start_date date not null, end_date date not null,
  status text not null default 'planejado', owner text, notes text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

-- ---------- gatilhos, RLS e tempo real ----------
do $$
declare t text;
begin
  foreach t in array array['members','events','pipeline_stages','feedbacks','blocks','people','checklist_items','ab_items','activations','run_of_show','contents','deliverables']
  loop
    execute format('drop trigger if exists trg_touch on roga.%I', t);
    execute format('create trigger trg_touch before update on roga.%I for each row execute function roga.touch_updated_at()', t);
    execute format('alter table roga.%I enable row level security', t);
    execute format('drop policy if exists "membros leem" on roga.%I', t);
    execute format('create policy "membros leem" on roga.%I for select to authenticated using (roga.is_member())', t);
    if t <> 'members' then
      execute format('drop policy if exists "editores escrevem" on roga.%I', t);
      execute format('create policy "editores escrevem" on roga.%I for all to authenticated using (roga.can_edit()) with check (roga.can_edit())', t);
    end if;
    begin
      execute format('alter publication supabase_realtime add table roga.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

grant select, insert, update, delete on all tables in schema roga to authenticated;
grant all on all tables in schema roga to service_role;
grant execute on all functions in schema roga to authenticated, service_role;

drop policy if exists "admins gerenciam equipe" on roga.members;
create policy "admins gerenciam equipe" on roga.members for all to authenticated
  using (roga.member_role() = 'admin') with check (roga.member_role() = 'admin');

-- Primeiro admin (rode uma vez, trocando o e-mail):
-- insert into roga.members (email, name, role) values ('seu-email@empresa.com.br', 'Seu nome', 'admin');

alter function roga.touch_updated_at() set search_path = roga;
alter function roga.is_member() set search_path = roga;
alter function roga.can_edit() set search_path = roga;
revoke execute on function roga.member_role() from anon;
