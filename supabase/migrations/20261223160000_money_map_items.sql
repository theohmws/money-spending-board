-- "My money map": where each account, policy, fund, asset and debt is held,
-- so the owner's family can find it. See
-- openspec/changes/2026-12-23-money-map.
--
-- Rows are the owner's alone (RLS below); family sees them only through the
-- letter the owner copies or downloads.
create table spending_board.money_map_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in (
    'bank', 'insurance', 'fund', 'retirement',
    'asset', 'digital', 'debt', 'contact'
  )),
  name text not null check (char_length(name) between 1 and 200),
  detail text not null default '' check (char_length(detail) <= 1000),
  -- Approximate, in baht. Always positive: `category = 'debt'` is what makes
  -- it count against the net total.
  value numeric(14, 2) not null default 0 check (value >= 0),
  beneficiary text not null default '' check (char_length(beneficiary) <= 200),
  docs_location text not null default ''
    check (char_length(docs_location) <= 1000),
  todo text not null default '' check (char_length(todo) <= 2000),
  family_told boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists money_map_items_user_id_idx
  on spending_board.money_map_items (user_id);

alter table spending_board.money_map_items enable row level security;

create policy "Users can view their own money map items"
  on spending_board.money_map_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own money map items"
  on spending_board.money_map_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own money map items"
  on spending_board.money_map_items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own money map items"
  on spending_board.money_map_items for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- No grant to anon: signed-out visitors can't reach this table at all.
grant select, insert, update, delete
  on spending_board.money_map_items to authenticated;
grant all on spending_board.money_map_items to service_role;
