# Family can view the money map in the app

## Why

Family only sees the money map if the owner sends the letter, and that copy goes stale as soon as an item changes.

## What Changes

- The owner creates an invite link per person from the letter tab, sees who can view, and can remove access.
- Whoever opens the link signs in (free account), accepts, and sees the current letter, read-only.
- Viewers find maps shared with them at the top of their own money map page and can stop viewing.
- A new table, `spending_board.money_map_viewers`, and two functions, `accept_money_map_invite` and `shared_money_map`.

## Impact

- Adds the `20261225090000_money_map_viewers.sql` migration. It must be applied before the release: without it the sharing card shows an error (the rest of the page still works).
- Replaces Decision 2 of `2026-12-23-money-map` ("family gets the letter, not access"). The letter can still be copied and downloaded.
