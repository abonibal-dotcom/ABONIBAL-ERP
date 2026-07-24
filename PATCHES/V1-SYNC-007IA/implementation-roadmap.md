# Recommended Implementation Roadmap

## V1-SYNC-007IB - Canonical Account Timezone Configuration Foundation

- Type: Functions/configuration foundation.
- Changes: trusted settings schema/provider, owner/admin authorization source,
  revisioned update, audit event, Rules draft, emulator tests.
- Deployment: none.
- Dependency: V1-SYNC-007IA owner decisions 001-004.
- Stop gate: no trustworthy owner/admin authority or no account-scoped source.

## V1-SYNC-007IC - Browser App Check and Node 22 Readiness

- Type: browser security integration and toolchain proof.
- Changes: reCAPTCHA Enterprise App Check initialization, Functions client
  ordering, isolated debug/emulator policy, Node 22 CI/toolchain.
- Deployment: owner-controlled TEST browser/Console proof only if explicitly
  authorized in that mission.
- Dependency: TEST web app/provider registration.
- Stop gate: valid authenticated App Check request cannot be proven.

## V1-SYNC-007ID - Commercial StockMovement Authority Split

- Type: sync capability/transport and Rules preparation.
- Changes: mutation-specific browser routes, remove generic commercial
  capability, restrict approved non-commercial routes, Rules emulator tests.
- Deployment: none until trusted handlers and browser gateway are ready.
- Dependency: V1-SYNC-007IC.
- Stop gate: issue/cancel can still appear cloud-capable through browser
  movement routes or old generic fallback.

## V1-SYNC-007J - Trusted Commercial Execution Handler Integration

- Type: trusted Functions plus browser command gateway.
- Scope: Invoice issue, Invoice cancellation, and InvoiceReturn execution
  together; canonical timezone, allocation, numbering, atomic publication,
  App Check, Auth, membership, idempotency, and conflict validation.
- Browser: active mode is trusted-first; disabled mode remains local-only.
- Rules: final lockdown files and emulator proof, but no deployment unless the
  mission explicitly includes the controlled TEST sequence.
- Dependency: V1-SYNC-007IB, 007IC, and 007ID.
- Stop gate: any command lacks trusted atomic publication or an old client can
  publish a partial commercial group.

## V1-SYNC-007K - TEST Deployment and End-to-End Trusted Execution Validation

- Type: TEST-only deployment and QA.
- Order: App Check-ready browser, Node 22 Functions, trusted browser gateway,
  coordinated Rules lockdown, controlled activation, desktop/phone validation.
- Firebase target: `abonibal-erp-test` only.
- Stop gate: any security, isolation, visibility, retry, or device failure.
- Production: no deployment or implied approval.

## Later Gates

V1-SYNC-009 remains responsible for non-destructive migration/backfill,
counts/IDs/hashes, derived balances, conflict stop behavior, and explicit
owner-approved cutover. Success on TEST is not production authorization.
