# Design

1. **One row per item, not a `board_settings` JSON column.** Items are added, edited and deleted one at a time. A single JSON value would let two devices overwrite each other's whole list.
2. **Private by RLS; family gets the letter, not access.** No sharing between accounts. The letter is what leaves the app, when the owner sends it.
3. **Not end-to-end encrypted.** Rows are protected like transactions are: by RLS, readable by whoever administers the database. So full account numbers, ID numbers, passwords and seed phrases are rejected before saving (`looksSensitive`). This is a pattern check in the browser that catches common mistakes, not a guarantee.
4. **Phone numbers are accepted only for contacts and in "who to contact".** Elsewhere a 10-digit number can't be told apart from a Thai bank account number.
5. **Nothing is seeded.** The prototype opened with sample items; in a real account those would be saved as if true, so an empty state is shown instead.
6. **Opened from the profile, not the bottom bar.** It is filled in once and rarely revisited, and a sixth item would push the add button off centre.
7. **Delete then undo**, the same as transactions: the row is deleted at once and re-inserted with its original id within 8 seconds.
