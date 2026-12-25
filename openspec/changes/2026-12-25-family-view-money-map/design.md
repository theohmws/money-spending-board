# Design

1. **An account is required; no public link.** Anyone holding a public link could read the owner's finances, and the owner could not tell who had. With an account, the owner sees who can view and can remove one person.
2. **A single-use link, not a list of emails.** Matching on email is only as safe as email confirmation, and family often signs in with a different address than expected. The link binds to the first account that accepts it, and the owner then sees that account's email. The risk that is left is someone else opening the link first; it expires after 7 days and shows up as an unexpected email.
3. **Only a digest of the code is stored**, and the code sits after the `#` in the link, so it is not in the database, server logs or referrers. It is shown once.
4. **`money_map_items` stays owner-only by RLS.** Viewers read through `shared_money_map()`. A viewer policy on the table would have made the owner's items appear in the viewer's own list on any client that selects without filtering by user, including versions still cached on phones.
5. **No update grant and column-level insert.** A client can't attach a viewer who never opened a link, extend the expiry or read digests.
6. **Viewers see the letter, not the list.** The owner can check exactly what family sees, on the same screen where they invite.
7. **Accepting takes a tap.** It reveals the viewer's email to the owner, so opening the link alone doesn't do it.
8. **Access starts at once**, not when the owner is gone. The app has no reliable way to know that.
