# Design

1. **Supabase Auth is the OAuth server.** Claude's custom connectors sign users in with OAuth and can't send the board's `msb_` API tokens on every plan. Supabase Auth already holds the users and handles registration, PKCE and refresh.
2. **Limits live in the database.** An OAuth token from Supabase Auth acts as the user on the whole Data API, not only through this server. Restrictive policies on the token's `client_id` claim close everything except reading, adding and editing transactions and reading import rules. Two `SECURITY DEFINER` functions bypass policies, so they check it themselves.
3. **No delete.** A wrong delete made by chat has no undo bar. Editing returns the values from before, so it can be put back.
4. **Only Claude can be approved.** With dynamic registration, anyone can register an app called "Claude". The consent page ignores the name and refuses any return address that is not claude.ai, claude.com or this computer (Claude Code).
5. **Tokens are checked with Supabase Auth on each request** (`getUser`), not only by signature. Disconnecting takes effect at once, and it works with either kind of signing key.
6. **`email` is the only scope asked for.** `openid` fails on projects that still sign with the legacy shared secret, and scopes don't limit data access anyway.
7. **Guessed categories are marked for review.** When Claude leaves the category out, the user's import rules pick one, as for the iOS Shortcut.
8. **Not verified:** whether Supabase Auth lets an OAuth token change the account itself (`PUT /auth/v1/user`). Decision 4 keeps tokens in Claude's hands; turning on "Secure password change" in the dashboard covers the password.
