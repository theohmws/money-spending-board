# Design

1. **Notes are written by hand, not taken from the changelog.** Commit messages are in English and written for developers.
2. **Notes wait under `unreleased`.** The version number isn't known until semantic-release runs after the merge. Its npm step runs `npm version`, which runs our `version` script, so no extra plugin is needed.
3. **Seen is remembered per browser** (`msb_whats_new_seen`), as a version number. Notes newer than it are shown together, so skipping versions loses nothing.
4. **No remembered version.** `msb_has_logged_in` tells someone who already used the app, who gets the latest notes, from someone new, who gets none.
5. **Only closing counts as seen**, so a reload before reading shows it again. A pending family invite goes first; the notes wait for the next visit.
6. **One update signal.** The bar on `controllerchange` is removed: it appeared on pages that were already up to date, next to this dialog. Comparing with `/version.json` covers a page left open.
