-- Roga Wellness · Organizador de eventos
-- Tabelas, segurança (RLS: só e-mails da tabela members) e tempo real.

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- equipe ----------
create table if not exists public.members (
  id text primary key default gen_random_uuid()::text,
  email text not null unique,
  name text not null,
  role text not null default 'editor' check (role in ('admin','editor','leitor')),
  position double precision default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create or replace function public.member_role() returns text language sql stable security definer set search_path = public as $$
  select role from public.members where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) limit 1
$$;
create or replace function public.is_member() returns boolean language sql stable as $$ select public.member_role() is not null $$;
create or replace function public.can_edit() returns boolean language sql stable as $$ select public.member_role() in ('admin','editor') $$;

-- ---------- edições ----------
create table if not exists public.events (
  id text primary key default gen_random_uuid()::text,
  name text not null, edition text not null, date date, start_time text, end_time text, venue text,
  capacity integer, ticket_goal numeric, status text not null default 'planejamento' check (status in ('planejamento','ativo','encerrado')),
  notes text, position double precision default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.pipeline_stages (
  id text primary key default gen_random_uuid()::text,
  type text not null check (type in ('influenciador','patrocinador','professor','convidado')),
  name text not null, color text not null default 'neutral', is_won boolean default false, is_lost boolean default false,
  ghl_pipeline_id text, ghl_stage_id text, position double precision default 0,
  created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.feedbacks (
  id text primary key default gen_random_uuid()::text,
  edition text not null, area text not null, kind text not null default 'erro' check (kind in ('erro','acerto','sugestao')),
  severity text not null default 'media', description text not null, action text, source text,
  status text not null default 'aberto' check (status in ('aberto','enderecado','descartado')),
  addressed_event_id text references public.events(id) on delete set null,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.blocks (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  name text not null, color text default 'neutral', owner text, description text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.people (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  type text not null check (type in ('influenciador','patrocinador','professor','convidado')),
  name text not null, handle text, company text, email text, phone text,
  stage_id text references public.pipeline_stages(id) on delete set null,
  value numeric, followers integer, modality text, quota text, owner text, notes text,
  ghl_contact_id text, ghl_opportunity_id text, ghl_synced_at timestamptz,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);
create index if not exists people_ghl_opp on public.people(ghl_opportunity_id);

create table if not exists public.checklist_items (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  block_id text not null references public.blocks(id) on delete cascade,
  title text not null, owner text, due_date date,
  status text not null default 'todo' check (status in ('todo','doing','done','blocked')),
  priority text not null default 'media', phase text not null default 'pre', notes text,
  feedback_id text references public.feedbacks(id) on delete set null,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.ab_items (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  moment text not null, item text not null, supplier text, quantity numeric, unit text, unit_cost numeric,
  serve_time text, location text, dietary text, status text not null default 'cotando', owner text,
  sponsor_id text references public.people(id) on delete set null, notes text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.activations (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  sponsor_id text references public.people(id) on delete set null,
  title text not null, what_we_do text, location text, start_time text, end_time text,
  deliverables text, materials text, kpi text, owner text, status text not null default 'ideia', notes text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.run_of_show (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  start_time text not null default '', end_time text, title text not null, location text,
  kind text not null default 'aula', owner text, team text, description text,
  person_id text references public.people(id) on delete set null, status text not null default 'planejado',
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.contents (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  phase text not null default 'pre', date date, time text, channel text not null, format text, title text not null,
  description text, owner text, person_id text references public.people(id) on delete set null,
  status text not null default 'ideia', link text,
  position double precision default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);

create table if not exists public.deliverables (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events(id) on delete cascade,
  person_id text references public.people(id) on delete cascade,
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
    execute format('drop trigger if exists trg_touch on public.%I', t);
    execute format('create trigger trg_touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "membros leem" on public.%I', t);
    execute format('create policy "membros leem" on public.%I for select to authenticated using (public.is_member())', t);
    if t <> 'members' then
      execute format('drop policy if exists "editores escrevem" on public.%I', t);
      execute format('create policy "editores escrevem" on public.%I for all to authenticated using (public.can_edit()) with check (public.can_edit())', t);
    end if;
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

drop policy if exists "admins gerenciam equipe" on public.members;
create policy "admins gerenciam equipe" on public.members for all to authenticated
  using (public.member_role() = 'admin') with check (public.member_role() = 'admin');

-- Primeiro admin (rode uma vez, trocando o e-mail):
-- insert into public.members (email, name, role) values ('seu-email@empresa.com.br', 'Seu nome', 'admin');
