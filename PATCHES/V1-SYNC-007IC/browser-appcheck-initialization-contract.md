# Browser App Check Initialization Contract

## Scope

V1-SYNC-007IC adds a browser App Check foundation only. It does not call a
commercial callable, register a handler, alter SyncMode, or deploy Firebase
resources.

## Provider and Configuration

- Provider: reCAPTCHA Enterprise only.
- Public configuration field:
  `VITE_FIREBASE_APPCHECK_RECAPTCHA_ENTERPRISE_SITE_KEY`.
- Token auto-refresh: enabled.
- Site key: never hardcoded by runtime source.
- Missing key: readiness becomes `not_configured` with
  `APP_CHECK_NOT_CONFIGURED`.
- Provider failure: readiness becomes `failed` with
  `APP_CHECK_INITIALIZATION_FAILED`.
- No fallback to reCAPTCHA v3, no-op providers, or disabled verification.

## Initialization Order

`FirebaseAuthClient` now establishes this order:

1. Create the Firebase App.
2. Initialize `FirebaseAppCheckBootstrap`.
3. Create Firebase Auth.
4. Expose Firebase App/Auth to the rest of the application.

`TrustedFunctionsClientFactory` independently requires App Check readiness
before it can create a Functions client. No Functions client or callable is
created during normal startup in this mission.

## Readiness

The only states are `uninitialized`, `ready`, `not_configured`, and `failed`.
Safe diagnostics contain the state, fixed provider name, local-debug category,
and a safe failure code. They contain no token, site key, provider error
payload, Firebase configuration, account identity, or Auth identity.

Initialization is idempotent. A second call returns the existing readiness and
does not create a second App Check instance.

## Local Application Boundary

Missing App Check configuration does not prevent Auth, RTDB initialization,
local products, local invoices, or disabled-mode application behavior. It
blocks only the trusted Functions client foundation.
