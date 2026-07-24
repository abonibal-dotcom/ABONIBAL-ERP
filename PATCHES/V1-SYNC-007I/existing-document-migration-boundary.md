# Existing Document and Migration Boundary

V1-SYNC-007I does not inspect or modify existing local or cloud commercial
records.

- Existing Invoice and InvoiceReturn scans: `0`.
- Existing number rewrites: `0`.
- ID or snapshot rewrites: `0`.
- Historical proof generation: `0`.
- Background allocation: `0`.
- Migration/backfill: `NONE`.

Only explicit synthetic service calls in unit and Emulator tests allocate
numbers. No user record or operational commercial state is used.

V1-SYNC-009 remains responsible for historical duplicate-number audit,
provisional-number handling, legacy issued/executed records, migration
verification, and owner-approved cutover mapping.
