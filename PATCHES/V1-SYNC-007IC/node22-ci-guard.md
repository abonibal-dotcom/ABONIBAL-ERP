# Node 22 CI Guard

## Workflow

`.github/workflows/functions-node22-validation.yml` adds an isolated validation
job with:

- `actions/setup-node` pinned to Node 22.
- pnpm pinned to `11.10.0`.
- frozen-lockfile install.
- Java 21 for Firebase database Emulator.
- exact Node-major assertion.
- browser TypeScript/build/App Check smoke.
- Functions build/unit tests.
- Functions Emulator callable denial smoke.
- serial receipt/allocation/publication/numbering/timezone database suites.

All Firebase Emulator commands name:

- `--project abonibal-erp-test`
- an explicit TEST config file
- explicit Emulator products only

The workflow does not deploy Functions, Hosting, Database Rules, or any other
Firebase resource.

## Guard Purpose

The checked-in workflow is a future regression guard. It is not used as the
local proof; V1-SYNC-007IC separately executed the same critical paths with an
actual Node `v22.23.1` process.
