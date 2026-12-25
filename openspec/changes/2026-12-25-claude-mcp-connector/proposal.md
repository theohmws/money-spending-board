# Claude connector

## Why

The user wants to ask Claude about their spending and record entries by chat, using their real data in the board.

## What Changes

- An MCP server (Supabase Edge Function `mcp`) that Claude adds as a custom connector. Claude can work with every part of the board: transactions, tax figures, the money map and settings.
- A page, `/oauth/consent`, where the user signs in and approves Claude.
- "Connect Claude" on the Profile page: the address, the steps, and disconnecting.
- Database rules that limit what any connected app can reach.

## Impact

- New migration, new Edge Function.
- Supabase dashboard: OAuth server on, dynamic client registration on, consent path `/oauth/consent/`.
