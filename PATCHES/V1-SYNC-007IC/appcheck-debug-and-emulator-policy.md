# App Check Debug and Emulator Policy

## Unit Tests

Unit/smoke tests inject adapters. They make no reCAPTCHA network request,
request no App Check token, and persist no token.

## Local Development

Local App Check debug mode requires both:

- Vite development mode.
- Explicit `VITE_FIREBASE_APPCHECK_DEBUG_ENABLED=true`.

The browser source does not contain a committed debug token. When a developer
explicitly enables Firebase SDK debug mode, any SDK-generated manual token is
local-only and must not be copied into source, logs, screenshots, reports, or
tracked files.

Functions Emulator connection is available only through an explicit
development option on `TrustedFunctionsClientFactory`. Supplying Emulator
options outside development fails with `FUNCTIONS_EMULATOR_NOT_ALLOWED`.

## Production Build

A debug request when `development !== true` or `production === true` is denied
before App Check SDK initialization with `APP_CHECK_DEBUG_MODE_DENIED`.

- Production debug provider: unavailable.
- No-op provider: unavailable.
- Fake token fallback: unavailable.
- Debug token in bundle/source: none.

## Deployed TEST

Deployed TEST must use reCAPTCHA Enterprise, a valid TEST origin, and real
Firebase App Check verification. Console registration, site-key provisioning,
and allowed-origin configuration are external gates and remain not proven by
this local mission.
