# What's new

## Why

The app tells people that a new version is out, but never what changed in it.

## What Changes

- A "What's new" dialog that opens once after an update, and from the Profile page at any time.
- Notes written in Thai and English in the PR that makes the change, and given their version number at release.
- The update bar no longer appears on a page that is already the new version.

## Impact

- `package.json`: a `version` script and an explicit `assets` list for `@semantic-release/git`.
- The People known app uses the same design.
