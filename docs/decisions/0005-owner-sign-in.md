# 0005. One owner account with a private profile

Accepted by the owner. This amends [decision 0004](0004-browser-only-profile.md) and the "no accounts" boundary for the owner only. Visitors still use every part of the app without an account, with their profile kept in their browser.

## Decision

- One Supabase Auth account, created by hand in the dashboard. The app offers sign-in, sign-out and a password change while signed in. It has no sign-up, invitation, email reset or provider sign-in.
- The database designates the owner. `owner_private.owner` holds one Auth user id, inserted by an operator in the SQL editor. No API role can read or change that table. `public.is_owner()` answers only about the caller.
- `public.owner_profile` holds the profile and destination preferences. Row level security allows a row only when its `user_id` is the caller and the caller is the owner. Anonymous callers have no grant. The app uses the publishable key with the owner's own token and never a service key.
- The Next.js server talks to Supabase. Tokens live in HttpOnly, SameSite=Lax cookies, Secure in production, and are renewed in the request proxy. The browser never connects to Supabase.
- The signed-in profile is held in page memory and never written to browser storage. A profile already saved in the browser is copied to the account only on explicit approval, and the browser copy is then removed.
- Eligibility results are computed in the owner's browser from the profile the server sends to the signed-in owner.
- Applications, documents, shortlists and IELTS progress stay in the browser. They are not synced.
- Profile version 2 adds `timeZone`, `comparisonCurrency` and `preferredSpecialisation`. Version 1 files and saved records stay valid. These fields are recorded preferences: dates keep using Asia/Dhaka and no currency conversion exists.

## Consequences

The owner profile is now centralized personal data and depends on Supabase being available. When it is not, the signed-in workspace says so instead of falling back to browser storage. There is no email recovery: a lost password is reset by the operator in the Supabase dashboard. Code deployed before the migration or the owner designation leaves the public site unchanged and reports sign-in as unavailable.
