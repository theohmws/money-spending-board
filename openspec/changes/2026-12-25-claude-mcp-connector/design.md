# Design

1. **Supabase Auth is the OAuth server.** Claude's custom connectors sign users in with OAuth and can't send the board's `msb_` API tokens on every plan. Supabase Auth already holds the users and handles registration, PKCE and refresh.
2. **Limits live in the database.** An OAuth token from Supabase Auth acts as the user on the whole Data API, not only through this server. The user wants Claude to reach every part of the board, so only two things are closed, by restrictive policies on the token's `client_id` claim: API tokens, which would keep working after Claude is disconnected, and money map sharing, which involves other people. Two `SECURITY DEFINER` functions bypass policies, so they check it themselves.
3. **Deletes and edits can be put back.** There is no undo bar in a chat, so these tools are marked destructive (Claude asks first) and return the values from before.
4. **Only Claude can be approved.** With dynamic registration, anyone can register an app called "Claude". The consent page ignores the name and refuses any return address that is not claude.ai, claude.com or this computer (Claude Code).
5. **Tokens are checked with Supabase Auth on each request** (`getUser`), not only by signature. Disconnecting takes effect at once, and it works with either kind of signing key.
6. **`email` is the only scope asked for.** `openid` fails on projects that still sign with the legacy shared secret, and scopes don't limit data access anyway.
7. **Guessed categories are marked for review.** When Claude leaves the category out, the user's import rules pick one, as for the iOS Shortcut.
8. **Not verified:** whether Supabase Auth lets an OAuth token change the account itself (`PUT /auth/v1/user`). Decision 4 keeps tokens in Claude's hands; turning on "Secure password change" in the dashboard covers the password.
9. **Rules are shared, not copied.** The tax and money map tools import the board's own `thaiTax.ts`, `moneyMapRules.ts` and `boardDefaults.ts`, so those files must stay import-free.
10. **A board that is already open doesn't see Claude's changes** until it is reloaded, and saving a tax year there overwrites what Claude saved for it. Language and theme are kept per device, so Claude can't change them.
11. **The address is on the board's own domain** (`/api/mcp`), at the user's request. The site is a static export with no server of its own, so Vercel forwards that path to the Edge Function. The protected-resource metadata names the public address, since Claude refuses to sign in when it differs from the one the user entered.
