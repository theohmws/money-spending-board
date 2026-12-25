# Public tax calculator

## Why

The app has almost no users, and nobody can try it without signing up. Thai tax filing runs from January to March, when people search for a tax calculator. The Tax tab already does this job behind the login.

## What Changes

- A public page, `/tax`, with the tax calculator. No account needed.
- Numbers typed there carry over to the Tax tab after sign-up.
- A link to it from the landing page.
- `sitemap.xml` and `robots.txt` name the real site instead of `example.com`; pages get Thai titles, canonical links and a share image.
- The boilerplate `about` and `blog` pages are removed.

## Impact

- No database change.
