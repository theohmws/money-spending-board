# Money map

## Why

If the user is suddenly not around, their family has no list of where the money, insurance, funds and debts are. The board already holds the user's day-to-day money, so it is the natural place for that list.

## What Changes

- A money map page, opened from the profile, listing accounts, policies, funds, assets, debts and contacts.
- A "findable by family" score with the gaps left on each item.
- A letter for family generated from the items, which can be copied or downloaded.
- A new table, `spending_board.money_map_items`, private to its owner.

## Impact

- Needs the `20261223160000_money_map_items.sql` migration applied before release. Until then the page shows its load error; the rest of the app is unaffected.
