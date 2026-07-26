# Node 22 Runtime Proof

## Exact Process

- Node process version: `v22.23.1`.
- Platform: `win32`.
- Architecture: `x64`.
- Functions target in `functions/package.json`: Node `22`.
- Functions target in `firebase.functions.test.json`: `nodejs22`.

The executable was installed into an isolated system temporary directory and
used directly. The Node process itself ran `scripts/assert-node22.mjs`,
Functions TypeScript, Vitest, Firebase CLI, database Emulator tests, and
Functions Emulator tests.

## Results Under Node 22

- Node-major assertion: PASS.
- Browser TypeScript: PASS.
- Browser production build: PASS.
- Browser App Check smoke: PASS (`11/11`).
- Functions TypeScript/build: PASS.
- Functions unit tests: PASS (`12` files, `84/84`).
- Database Emulator suite: PASS (`5` files, `32/32`).
- Functions Emulator callable smoke: PASS.
- V1-SYNC-004 through V1-SYNC-007IB regressions: PASS.

The database suites run with `--no-file-parallelism` because each suite owns
and clears the same Emulator database. Parallel file execution caused fixture
interference; serial execution passed all `32/32` checks.

## Previous Toolchain Difference

The V1-SYNC-006E smoke previously used CommonJS `require` inside an ESM
project. Its test-only import was changed to standard ESM. It then passed every
check under Node 22. No runtime source or commercial behavior changed.

Previous Node 24-only gate for covered suites: CLOSED.
