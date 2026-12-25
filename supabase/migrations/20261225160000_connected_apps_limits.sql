-- Limits what a connected app (Claude, through the `mcp` Edge Function) can
-- reach. See openspec/changes/2026-12-25-claude-mcp-connector.
--
-- An app the user connects gets an OAuth access token that acts as that user
-- everywhere, so the owner-only policies alone would let it read and change
-- everything. Those tokens carry a `client_id` claim and the board's own
-- sessions don't. Restrictive policies are ANDed with the existing ones, so
-- the board itself is unaffected.
--
-- What is left for a connected app: read, add and edit transactions, and read
-- the import rules.

create or replace function spending_board.is_connected_app()
returns boolean
language sql
stable
set search_path = ''
as $$
  select (select auth.jwt()) ->> 'client_id' is not null;
$$;

revoke all on function spending_board.is_connected_app() from public, anon;
grant execute on function spending_board.is_connected_app() to authenticated;

create policy "Connected apps cannot delete transactions"
  on spending_board.transactions as restrictive for delete
  to authenticated
  using (not (select spending_board.is_connected_app()));

create policy "Connected apps cannot add import rules"
  on spending_board.import_category_rules as restrictive for insert
  to authenticated
  with check (not (select spending_board.is_connected_app()));

create policy "Connected apps cannot change import rules"
  on spending_board.import_category_rules as restrictive for update
  to authenticated
  using (not (select spending_board.is_connected_app()));

create policy "Connected apps cannot delete import rules"
  on spending_board.import_category_rules as restrictive for delete
  to authenticated
  using (not (select spending_board.is_connected_app()));

-- Holds tax figures and the user's own names, so it is closed completely;
-- connected_app_budget() below hands out the two values that are needed.
create policy "Connected apps cannot use board settings"
  on spending_board.board_settings as restrictive for all
  to authenticated
  using (not (select spending_board.is_connected_app()));

-- An app that could add a token here would keep access after being removed.
create policy "Connected apps cannot use api tokens"
  on spending_board.api_tokens as restrictive for all
  to authenticated
  using (not (select spending_board.is_connected_app()));

create policy "Connected apps cannot use the money map"
  on spending_board.money_map_items as restrictive for all
  to authenticated
  using (not (select spending_board.is_connected_app()));

create policy "Connected apps cannot use money map sharing"
  on spending_board.money_map_viewers as restrictive for all
  to authenticated
  using (not (select spending_board.is_connected_app()));

-- The user's budget split and monthly income, and nothing else from
-- board_settings. SECURITY DEFINER because that table is closed above.
create or replace function spending_board.connected_app_budget()
returns table (ratios jsonb, monthly_income text)
language sql
stable
security definer
set search_path = ''
as $$
  select s.ratios, s.profile ->> 'monthlyIncome'
  from spending_board.board_settings s
  where s.user_id = (select auth.uid());
$$;

revoke all on function spending_board.connected_app_budget()
  from public, anon;
grant execute on function spending_board.connected_app_budget()
  to authenticated;

-- These two bypass RLS, so the policies above don't cover them. Same bodies
-- as in 20261225090000_money_map_viewers.sql plus the connected-app check.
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
  if me is null or spending_board.is_connected_app() then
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
    and not spending_board.is_connected_app()
    and exists (
      select 1 from spending_board.money_map_viewers v
      where v.owner_id = shared_money_map.owner
        and v.viewer_id = (select auth.uid())
    )
  order by i.created_at desc;
$$;
