# Security and Secret Boundary

## Tracked Configuration

`.env.example` contains field names and empty/default-safe values only. The
real `.env` was not read, printed, staged, or modified.

Tracked source contains:

- no real reCAPTCHA Enterprise site key.
- no App Check token.
- no App Check debug token value.
- no Firebase Auth token.
- no service-account key.
- no Admin credential.

The App Check readiness state stores no token, site key, or raw SDK error.
App Check and trusted Functions foundation source contains no application
logging.

## Callable Security

Both exported Functions callables retain `enforceAppCheck: true`. The trusted
security guard still requires Auth, App Check, and explicit account membership.
No bypass and no callable with reduced enforcement were added.

## Firebase Boundaries

- Firebase target used for Emulator commands: `abonibal-erp-test`.
- Functions deployment: NO.
- Hosting deployment: NO.
- Database Rules modified/deployed: NO/NO.
- App Check Console modified: NO.
- Operational live RTDB writes/listeners: `0/0`.
- Existing records modified: `0`.
- Migration/backfill: NONE.
- Production touched: NO.
