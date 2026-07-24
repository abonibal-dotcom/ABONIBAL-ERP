# V1-SYNC-007IA Pre-Deployment Gates Audit

## Mission

- Name: V1-SYNC-007IA - Trusted Execution Pre-Deployment Security Gates Audit and Plan
- Classification: Architecture / Security Gate Audit / Deployment Sequencing
- Base tag: `v1-sync-007i-canonical-commercial-document-number-allocation`
- Branch: `v1/sync-007ia-trusted-execution-predeployment-gates-audit-plan`
- Firebase target for future work: `abonibal-erp-test`
- Production: frozen and out of scope

This mission is documentation-only. It does not change browser runtime,
Functions runtime, Firebase Rules, capabilities, transports, handlers, data, or
deployment state.

## Current-State Findings

| Gate | Current state | Required state before trusted execution |
| --- | --- | --- |
| Account business timezone | No deployable account-scoped source | Validated IANA value at a trusted account-scoped path |
| Number allocator | Strict provider interface exists | Provider backed by canonical account configuration |
| Browser App Check | Firebase package present, no App Check initialization | TEST web app registered and browser token flow proven |
| Callable enforcement | `enforceAppCheck: true` | Valid TEST browser request proven; missing/invalid denied |
| Functions runtime | Declares Node 22; local audit ran on Node 24.18.0 | Build and tests repeated under Node 22 |
| StockMovement capability | Generic browser `stockMovements:append` | Mutation-specific routes with commercial actions absent from browser |
| StockMovement Rules | Any authenticated account member can append any type | Direct commercial types denied to ordinary clients |
| Trusted handlers | Runtime registry size is zero | Issue, cancellation, and Return execution handlers validated together |
| Active commercial flow | Browser durable groups publish sequential members | One trusted command request and trusted atomic publication |
| Default mode | `disabled` | Remains `disabled` through deployment and validation |

## Blocking Security Facts

1. `Config.store.timezone` is a hardcoded display/runtime constant, not an
   account-scoped canonical configuration source.
2. The Functions callable is App Check enforced, but the browser does not
   initialize App Check. A deployed callable is therefore not yet usable by the
   current browser.
3. The StockMovement operation builder, capability, transport, and Rules are
   generic. An ordinary account member can currently create
   `sale_deduction` or `sale_return` records directly.
4. Locking commercial movement Rules immediately would break the current
   ordered issue and cancellation groups after the Invoice member succeeds.
5. Invoice issue, Invoice cancellation, and InvoiceReturn execution must move
   behind the trusted boundary before both commercial movement types are
   locked.

## Deployment Gate Result

Trusted commercial execution is **NOT READY FOR DEPLOYMENT**. The required
implementation order is timezone configuration, App Check and Node 22 proof,
commercial authority split, all three trusted handlers and client gateway,
Rules lockdown, then controlled TEST activation.

Operational handlers registered: `0`.

Operational RTDB writes/listeners caused by this audit: `0 / 0`.

Migration/backfill: `NONE`.

Production touched: `NO`.
