# Existing Static Timezone Boundary

The browser currently contains `Config.store.timezone = "Asia/Baghdad"`.

That value remains unchanged for backward-compatible browser behavior, but it
is explicitly non-canonical:

- It is not account-scoped.
- It is not a trusted Functions setting.
- It is not an owner-approved persisted account value.
- It is not a migration or bootstrap source.
- It is not read by the trusted numbering factory.

V1-SYNC-007IB performs no browser source change, no account scan, no automatic
copy, no timezone seed, and no historical update.

Existing user records changed: `0`.

Existing account settings uploaded: `0`.

Document numbers rewritten: `0`.

Migration/backfill: `NONE`.
