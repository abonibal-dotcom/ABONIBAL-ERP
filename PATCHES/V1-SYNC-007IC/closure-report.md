# V1-SYNC-007IC Closure Report

## Mission

- Name: V1-SYNC-007IC - Browser App Check Foundation and Node.js 22 Runtime Proof
- Classification: Security Readiness / Browser App Check / Functions Runtime Validation
- Base tag: `v1-sync-007ib-canonical-account-business-timezone-configuration-foundation`
- Branch: `v1/sync-007ic-browser-appcheck-node22-runtime-readiness`
- Firebase target: `abonibal-erp-test` Emulator only

## Summary

The browser now initializes a single reCAPTCHA Enterprise App Check instance
after Firebase App creation and before Auth exposure. A non-operational trusted
Functions factory refuses to create a client unless App Check is ready. Missing
or failed App Check leaves local application behavior available while keeping
trusted Functions fail-closed.

An executable Node 22 proof, a pinned CI guard, Functions enforcement tests,
and browser App Check tests were added. The historical V1-SYNC-006E ESM test
launcher was corrected without changing runtime behavior.

## Changed Files

- `.env.example`
- `.github/workflows/functions-node22-validation.yml`
- `package.json`
- `src/modules/auth/firebase/FirebaseAuthClient.ts`
- `src/modules/firebase/app-check/FirebaseAppCheckBootstrap.ts`
- `src/modules/firebase/functions/TrustedFunctionsClientFactory.ts`
- `scripts/assert-node22.mjs`
- `scripts/v1-sync-006e-product-opening-group-smoke.ts`
- `scripts/v1-sync-007ic-appcheck-smoke.ts`
- `functions/src/callables/CommercialCommandCallables.ts`
- `functions/tests/unit/CommercialCommandCallableConfiguration.test.ts`
- `PATCHES/V1-SYNC-007IC/**`

## Validation

- Browser TypeScript/build: PASS/PASS.
- Browser App Check smoke: PASS (`11/11`).
- Exact Node process: `v22.23.1`, `win32`, `x64`.
- Functions build under Node 22: PASS.
- Functions tests under Node 22: PASS (`84/84`).
- Database Emulator under Node 22: PASS (`32/32`).
- Functions Emulator under Node 22: PASS.
- Prior browser/shared-sync regressions: PASS.
- Previous Node 24-only covered-suite difference: CLOSED.

## Security and Operational State

- Provider: reCAPTCHA Enterprise.
- Auto-refresh: enabled.
- Production debug mode: denied.
- Tokens/secrets committed or logged: `0`.
- Browser operational callables: `0`.
- Runtime commercial handlers: `0`.
- Execute capability/transport: absent/absent.
- Database Rules changes/deployment: none/no.
- Functions/Hosting deployment: no/no.
- Operational live RTDB writes/listeners: `0/0`.
- Existing records modified: `0`.
- Migration/backfill: none.
- Default SyncMode: `disabled`.
- Production touched: no.

## External Gate

TEST App Check Console registration, reCAPTCHA Enterprise site-key
provisioning, allowed origins, and deployed real-token enforcement remain NOT
PROVEN. No deployment may proceed until the owner proves those external gates.
Trusted StockMovement authority also remains PENDING.

## Final Result

**READY FOR ARCHITECT REVIEW**
