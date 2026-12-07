-- Sistema de gestão NL · estrutura do banco (rode uma vez no SQL Editor do Supabase)

-- 1) Perfis (um por usuário do login). O PRIMEIRO usuário criado vira "owner" (proprietária).
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  nome text,
  role text not null default 'collab' check (role in ('owner','collab')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner')
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, nome, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email,'@',1)),
          case when (select count(*) from public.profiles) = 0 then 'owner' else 'collab' end);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (true);
drop policy if exists profiles_update_owner on public.profiles;
create policy profiles_update_owner on public.profiles for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- 2) Dados compartilhados do escritório (uma linha por registro, agrupadas por "coll")
create table if not exists public.docs (
  coll text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (coll, id)
);
alter table public.docs enable row level security;

-- Coleções liberadas para colaboradores. Financeiro, orçamentos, CRM, custos e compras ficam SÓ para a proprietária.
create or replace function public.coll_open(c text) returns boolean
language sql immutable as $$
  select c not in ('fin','orc','rh','fixas','opp','fpag','compras','quotes')
$$;

drop policy if exists docs_select on public.docs;
create policy docs_select on public.docs for select to authenticated
  using (public.is_owner() or public.coll_open(coll));
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated
  with check ((public.is_owner() or public.coll_open(coll)) and (coll <> 'meta' or public.is_owner()));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated
  using ((public.is_owner() or public.coll_open(coll)) and (coll <> 'meta' or public.is_owner()))
  with check ((public.is_owner() or public.coll_open(coll)) and (coll <> 'meta' or public.is_owner()));
drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete to authenticated
  using ((public.is_owner() or public.coll_open(coll)) and (coll <> 'meta' or public.is_owner()));

-- 3) Espaço pessoal: cada usuário só enxerga as próprias linhas (nem outra proprietária vê)
create table if not exists public.private_docs (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner, id)
);
alter table public.private_docs enable row level security;
drop policy if exists private_all on public.private_docs;
create policy private_all on public.private_docs for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- 4) Atualização em tempo real entre aparelhos
alter publication supabase_realtime add table public.docs;
alter publication supabase_realtime add table public.private_docs;
