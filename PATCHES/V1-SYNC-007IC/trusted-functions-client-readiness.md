# Trusted Functions Client Readiness

## Factory

`TrustedFunctionsClientFactory` is a non-operational foundation around
`getFunctions()`. It caches one client and supports an explicit
development-only Emulator connection.

## Fail-Closed Contract

Client creation is blocked when:

- Firebase App is absent: `FIREBASE_APP_NOT_AVAILABLE`.
- App Check is uninitialized: `APP_CHECK_NOT_READY`.
- Site key is missing: `APP_CHECK_NOT_CONFIGURED`.
- App Check initialization failed: `APP_CHECK_INITIALIZATION_FAILED`.
- Production debug mode was requested: `APP_CHECK_DEBUG_MODE_DENIED`.
- Emulator configuration is requested outside development:
  `FUNCTIONS_EMULATOR_NOT_ALLOWED`.

No `httpsCallable()` binding exists in browser source. There are no browser
calls to `submitCommercialCommand` or `getCommercialCommandReceipt`.

## Security Independence

App Check readiness is not authorization. Any future trusted call still
requires:

- Firebase Auth.
- App Check.
- Explicit logical accountId.
- Account membership.
- Trusted command and lifecycle validation.

Firebase UID remains membership identity only and is never accountId.

The Functions callables retain `enforceAppCheck: true`. Unit tests prove
missing Auth and missing App Check denial at the trusted guard. Functions
Emulator proves both exported callables load and unauthenticated calls are
denied.

## Operational Status

- Browser operational callable calls: `0`.
- Operational command handlers: `0`.
- Invoice issue handler: absent.
- Invoice cancellation handler: absent.
- InvoiceReturn execute handler: absent.
- Execute capability/transport: absent/absent.
