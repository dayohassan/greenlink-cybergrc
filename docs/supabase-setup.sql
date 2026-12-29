-- Greenlink CyberGRC: Supabase setup
-- Run once in your Supabase project: Dashboard > SQL Editor > New query > paste > Run.
-- Creates organizations, members with roles, invitations, one shared workspace per organization,
-- and an access log. Row Level Security makes the database itself enforce who can see and change what.
--
-- Roles: admin (everything, manages users) · privacy and security officers (edit the program) · viewer (read only)

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 200),
  require_mfa boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'privacy', 'security', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index if not exists members_user_idx on public.members(user_id);

create table if not exists public.invites (
  org_id uuid not null references public.organizations(id) on delete cascade,
  email text not null check (email = lower(trim(email)) and email like '%_@_%'),
  role text not null check (role in ('admin', 'privacy', 'security', 'viewer')),
  invited_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (org_id, email)
);

create table if not exists public.workspaces (
  org_id uuid primary key references public.organizations(id) on delete cascade,
  data jsonb,
  version integer not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  updated_by_email text
);

create table if not exists public.access_log (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid,
  email text,
  action text not null,
  detail text,
  at timestamptz not null default now()
);
create index if not exists access_log_org_idx on public.access_log(org_id, at desc);

-- ---------- helpers ----------
-- The caller's role in an organization, or null. Security definer so policies don't recurse.
create or replace function public.my_role(p_org uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.members where org_id = p_org and user_id = auth.uid()
$$;

-- True when the session meets the MFA rules: users with an authenticator must use it,
-- and organizations that require MFA admit only two-step sessions.
create or replace function public.mfa_ok(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or (not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
          and not coalesce((select o.require_mfa from public.organizations o where o.id = p_org), false))
$$;

create or replace function public.log_row(p_org uuid, p_action text, p_detail text) returns void
language sql security definer set search_path = public as $$
  insert into public.access_log(org_id, user_id, email, action, detail)
  values (p_org, auth.uid(), auth.email(), p_action, p_detail)
$$;

-- ---------- row level security ----------
alter table public.organizations enable row level security;
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.workspaces enable row level security;
alter table public.access_log enable row level security;

drop policy if exists org_read on public.organizations;
create policy org_read on public.organizations for select to authenticated using (public.my_role(id) is not null);
drop policy if exists org_admin_update on public.organizations;
create policy org_admin_update on public.organizations for update to authenticated
  using (public.my_role(id) = 'admin' and public.mfa_ok(id)) with check (public.my_role(id) = 'admin');

drop policy if exists members_read on public.members;
create policy members_read on public.members for select to authenticated using (public.my_role(org_id) is not null);
drop policy if exists members_admin_update on public.members;
create policy members_admin_update on public.members for update to authenticated
  using (public.my_role(org_id) = 'admin' and public.mfa_ok(org_id)) with check (public.my_role(org_id) = 'admin');
drop policy if exists members_admin_delete on public.members;
create policy members_admin_delete on public.members for delete to authenticated
  using (public.my_role(org_id) = 'admin' and public.mfa_ok(org_id));

drop policy if exists invites_admin on public.invites;
create policy invites_admin on public.invites for all to authenticated
  using (public.my_role(org_id) = 'admin' and public.mfa_ok(org_id))
  with check (public.my_role(org_id) = 'admin' and public.mfa_ok(org_id));

drop policy if exists ws_read on public.workspaces;
create policy ws_read on public.workspaces for select to authenticated
  using (public.my_role(org_id) is not null and public.mfa_ok(org_id));
drop policy if exists ws_edit on public.workspaces;
create policy ws_edit on public.workspaces for update to authenticated
  using (public.my_role(org_id) in ('admin', 'privacy', 'security') and public.mfa_ok(org_id))
  with check (public.my_role(org_id) in ('admin', 'privacy', 'security'));

drop policy if exists log_admin_read on public.access_log;
create policy log_admin_read on public.access_log for select to authenticated
  using (public.my_role(org_id) = 'admin' and public.mfa_ok(org_id));

revoke all on public.organizations, public.members, public.invites, public.workspaces, public.access_log from anon;
grant select, update on public.organizations to authenticated;
grant select, update, delete on public.members to authenticated;
grant select, insert, update, delete on public.invites to authenticated;
grant select, update on public.workspaces to authenticated;
grant select on public.access_log to authenticated;

-- ---------- triggers ----------
-- Workspace saves: stamp who and when, and reject saves made on top of an older version.
create or replace function public.ws_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.version <> old.version + 1 then
    raise exception 'version_conflict' using errcode = '40001';
  end if;
  new.org_id := old.org_id;
  new.updated_at := now();
  new.updated_by := auth.uid();
  new.updated_by_email := auth.email();
  return new;
end $$;
drop trigger if exists ws_stamp on public.workspaces;
create trigger ws_stamp before update on public.workspaces for each row execute function public.ws_stamp();

-- Members: only role can change, an organization always keeps an admin, and every change is logged.
create or replace function public.members_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.org_id <> old.org_id or new.user_id <> old.user_id or new.email <> old.email then
      raise exception 'Only the role can be changed';
    end if;
  end if;
  if (tg_op = 'DELETE' or new.role <> 'admin') and old.role = 'admin'
     and not exists (select 1 from public.members m where m.org_id = old.org_id and m.role = 'admin' and m.user_id <> old.user_id) then
    raise exception 'An organization must keep at least one admin';
  end if;
  if tg_op = 'UPDATE' and new.role <> old.role then
    perform public.log_row(old.org_id, 'role_changed', old.email || ': ' || old.role || ' → ' || new.role);
  elsif tg_op = 'DELETE' then
    perform public.log_row(old.org_id, 'member_removed', old.email);
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists members_guard on public.members;
create trigger members_guard before update or delete on public.members for each row execute function public.members_guard();

create or replace function public.invites_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then perform public.log_row(new.org_id, 'invited', new.email || ' as ' || new.role); return new; end if;
  return old;
end $$;
drop trigger if exists invites_log on public.invites;
create trigger invites_log after insert on public.invites for each row execute function public.invites_log();

-- ---------- functions the app calls ----------
-- Create an organization; the caller becomes its first admin.
create or replace function public.create_organization(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_email text;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select email into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null then raise exception 'Confirm your email address first'; end if;
  insert into public.organizations(name) values (trim(p_name)) returning id into v_org;
  insert into public.members(org_id, user_id, email, role) values (v_org, auth.uid(), lower(v_email), 'admin');
  insert into public.workspaces(org_id) values (v_org);
  perform public.log_row(v_org, 'organization_created', trim(p_name));
  return v_org;
end $$;

-- Join every organization that invited the caller's confirmed email address.
create or replace function public.accept_invites() returns integer
language plpgsql security definer set search_path = public as $$
declare v_email text; n integer;
begin
  select lower(email) into v_email from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if v_email is null then return 0; end if;
  insert into public.members(org_id, user_id, email, role)
    select i.org_id, auth.uid(), v_email, i.role from public.invites i where i.email = v_email
    on conflict (org_id, user_id) do nothing;
  get diagnostics n = row_count;
  delete from public.invites where email = v_email;
  return n;
end $$;

-- Record an event (sign-in, sign-out, settings change) for an organization the caller belongs to.
create or replace function public.log_event(p_org uuid, p_action text, p_detail text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.my_role(p_org) is null then raise exception 'Not a member'; end if;
  if p_action not in ('signed_in', 'signed_out', 'timed_out', 'mfa_enabled', 'mfa_removed', 'password_changed', 'workspace_reset', 'backup_imported') then
    raise exception 'Unknown event';
  end if;
  perform public.log_row(p_org, p_action, left(p_detail, 300));
end $$;

revoke execute on function public.create_organization(text), public.accept_invites(), public.log_event(uuid, text, text),
  public.my_role(uuid), public.mfa_ok(uuid), public.log_row(uuid, text, text) from public, anon;
grant execute on function public.create_organization(text), public.accept_invites(), public.log_event(uuid, text, text),
  public.my_role(uuid), public.mfa_ok(uuid) to authenticated;
