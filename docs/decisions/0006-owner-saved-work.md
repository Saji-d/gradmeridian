# 0006. The owner's saved work lives in the account

Accepted by the owner on 2026-11-26. This amends [decision 0005](0005-owner-sign-in.md): applications, document checklists, reminders, bookmarks and IELTS progress are now stored for the owner. Visitors are unchanged and keep browser storage.

## Decision

- `public.owner_record` holds one row each for `applications`, `bookmarks` `ielts` and `planner`, with a revision number. Row level security allows only the designated owner. Anonymous callers have no grant.
- Server Functions read and write with the owner's own token. No service key.
- Signed-in records are fetched after the page loads and held in page memory. They are never in server-rendered markup or browser storage.
- A write succeeds only against the revision it started from. On a conflict the change is applied again to the newer copy. Edits describe their intent (bookmark or unbookmark, the fields changed) so replaying them is safe.
- Browser data from before sign-in moves only when the owner approves. It is merged, read back from the account, downloaded as a backup and only then offered for removal. Where both hold different values the account's stays and the difference is named. Planner import fills empty slots and preserves occupied account plans.
- Sign-out hides the data and keeps it saved. It warns first if any tab has unsaved changes.
- Changes not yet sent are also kept in IndexedDB, encrypted (AES-GCM) with a random key stored in the owner-only `device-key` row. Without a signed-in owner the key cannot be fetched, so the copy cannot be read. After a page was closed, they are merged three ways on the next sign-in; where both sides changed the same value the saved one stays and the unsent version is offered for download.

## Consequences and limits

- Saved work depends on Supabase being reachable. While a save fails the page says so and keeps the change. If the device blocks or fills IndexedDB, closing the page can still lose it. Recovery needs the site to load, which needs a connection. Browsers without Web Locks keep no device copy and are warned before sign-out. Moving browser data compares and removes it in one step, which browsers do not make atomic across tabs; the backup is downloaded first.
- Conflict handling is per change within one record, not field-level merging of two edits to the same field: the later save wins.
- A speaking recording counts toward the 4 MB record limit and the free database size.
- The planner uses its own additive migration. Until it is applied, signed-in planner edits and browser-plan import are disabled, and the other account records remain accessible.
- Before the original owner-record migration is applied, a signed-in owner is told saved work is unavailable; nothing is written to browser storage or removed.
