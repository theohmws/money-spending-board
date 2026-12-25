-- Lets the owner of a money map invite family to read it. See
-- openspec/changes/2026-12-25-family-view-money-map.
--
-- A row starts as an invite (viewer_id null) and becomes a viewer once
-- someone signed in opens the link. Only a SHA-256 digest of the link's code
-- is stored, like api_tokens.
--
-- money_map_items keeps its owner-only policies: viewers read through
-- shared_money_map() below, so no client that selects from the table can ever
-- mix someone else's items into its own list.
create table spending_board.money_map_viewers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  -- How the owner is introduced to the viewer.
  owner_name text not null check (char_length(owner_name) between 1 and 200),
  -- Who the owner made this link for.
  label text not null check (char_length(label) between 1 and 60),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  viewer_id uuid references auth.users (id) on delete cascade,
  viewer_email text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  unique (owner_id, viewer_id)
);

create index if not exists money_map_viewers_viewer_id_idx
  on spending_board.money_map_viewers (viewer_id);

alter table spending_board.money_map_viewers enable row level security;

create policy "Owners and viewers can view their own shares"
  on spending_board.money_map_viewers for select
  to authenticated
  using ((select auth.uid()) in (owner_id, viewer_id));

create policy "Owners can invite viewers"
  on spending_board.money_map_viewers for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

-- Either side can end it: the owner revokes, the viewer leaves.
create policy "Owners and viewers can end their own shares"
  on spending_board.money_map_viewers for delete
  to authenticated
  using ((select auth.uid()) in (owner_id, viewer_id));

revoke all on spending_board.money_map_viewers from anon, authenticated;
-- Column grants, no update: a client can't read a digest back, choose the
-- expiry, or attach a viewer who never opened the link.
grant select (
  id, owner_id, owner_name, label, viewer_id, viewer_email,
  created_at, expires_at, accepted_at
) on spending_board.money_map_viewers to authenticated;
grant insert (owner_id, owner_name, label, code_hash)
  on spending_board.money_map_viewers to authenticated;
grant delete on spending_board.money_map_viewers to authenticated;
grant all on spending_board.money_map_viewers to service_role;

-- SECURITY DEFINER because the invitee can't see the row until it is theirs.
-- Returns the owner's id on success and null for a code that is unknown,
-- expired or used by someone else (deliberately not saying which).
create or replace function spending_board.accept_money_map_invite(code text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  digest text := encode(sha256(convert_to(code, 'UTF8')), 'hex');
  invite spending_board.money_map_viewers;
begin
  if me is null then
    return null;
  end if;

  -- Locked so two people opening the same link can't both get in.
  select * into invite
    from spending_board.money_map_viewers
    where code_hash = digest
    for update;

  if not found or invite.owner_id = me then
    return null;
  end if;
  -- Opening the same link again is fine for whoever accepted it.
  if invite.viewer_id = me then
    return invite.owner_id;
  end if;
  if invite.viewer_id is not null or invite.expires_at <= now() then
    return null;
  end if;

  -- Already a viewer through an earlier link: this one isn't needed, and
  -- must not stay open for someone else.
  if exists (
    select 1 from spending_board.money_map_viewers v
    where v.owner_id = invite.owner_id and v.viewer_id = me
  ) then
    delete from spending_board.money_map_viewers where id = invite.id;
    return invite.owner_id;
  end if;

  update spending_board.money_map_viewers
    set viewer_id = me,
        viewer_email = (select u.email from auth.users u where u.id = me),
        accepted_at = now()
    where id = invite.id;
  return invite.owner_id;
end;
$$;

-- The owner's items, for a current viewer only; no rows for anyone else.
create or replace function spending_board.shared_money_map(owner uuid)
returns table (
  id uuid,
  category text,
  name text,
  detail text,
  value numeric,
  beneficiary text,
  docs_location text,
  todo text,
  family_told boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.category, i.name, i.detail, i.value, i.beneficiary,
         i.docs_location, i.todo, i.family_told, i.created_at, i.updated_at
  from spending_board.money_map_items i
  where i.user_id = shared_money_map.owner
    and exists (
      select 1 from spending_board.money_map_viewers v
      where v.owner_id = shared_money_map.owner
        and v.viewer_id = (select auth.uid())
    )
  order by i.created_at desc;
$$;

revoke all on function spending_board.accept_money_map_invite(text)
  from public, anon;
revoke all on function spending_board.shared_money_map(uuid)
  from public, anon;
grant execute on function spending_board.accept_money_map_invite(text)
  to authenticated;
grant execute on function spending_board.shared_money_map(uuid)
  to authenticated;
