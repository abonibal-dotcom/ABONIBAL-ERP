# Deployment and Rollback Sequencing

## Safety Principle

Default SyncMode remains `disabled` throughout preparation. No operational
multi-device commercial command is enabled until every timezone, App Check,
Node 22, handler, authority, Rules, and browser gate passes on TEST.

## Required Deployment Order

1. Implement and emulator-test the canonical timezone record, trusted
   owner/admin update path, audit event, and Functions provider.
2. Register the TEST web app in App Check Console and configure reCAPTCHA
   Enterprise.
3. Implement browser App Check initialization and Node 22 CI validation.
4. Deploy the App Check-ready browser to TEST while trusted commercial mode is
   still disabled; prove valid tokens without logging them.
5. Implement and emulator-test all three trusted commands: Invoice issue,
   Invoice cancellation, and InvoiceReturn execution.
6. Implement the SyncMode-aware browser command gateway. In active mode it
   submits one trusted request and does not run local-final commercial side
   effects.
7. Replace generic browser StockMovement append with specific approved
   non-commercial capabilities/transports. Remove commercial movement
   capability from the browser.
8. Deploy Functions to TEST under Node 22 with App Check enforcement. Keep
   operational active mode disabled.
9. Deploy the trusted-gateway browser release to TEST and verify command API
   compatibility while the commercial feature remains gated.
10. Deploy one coordinated Rules lockdown that denies direct commercial
    StockMovement writes and direct client Invoice issue/cancel or Return
    execute transitions.
11. Enable active mode for a controlled TEST account only, then run the full
    validation matrix.

Functions and browser code can be staged separately while the feature is
disabled. Rules lockdown and active-mode enablement must occur only after both
are deployed and proven. Old cached clients must be prevented from active
commercial execution; Rules must deny both the commercial record transition
and its movement so an old client cannot publish a partial cloud group.

## Safe Rollback States

| Failure | Safe rollback |
| --- | --- |
| Timezone absent/invalid | Keep command blocked; repair trusted setting; never fall back |
| App Check rejects valid browser | Disable active mode; keep data unchanged; repair provider/browser registration |
| Node 22 build/test fails | Do not deploy Functions |
| Functions deployment fails before Rules lock | Keep active mode disabled and existing Rules unchanged |
| Trusted handler rejects commands | Preserve rejection receipt; apply no local final state; keep active mode disabled |
| Browser deployment lags | Do not lock Rules or enable active mode |
| Functions deployed, Rules not locked | Keep feature disabled; do not claim trusted authority |
| Rules locked, Functions unavailable | Keep Rules locked; disable active mode; permit only explicit local-only workflow |
| Partial TEST validation failure | Stop, retain receipts/audit evidence, and open an independent fix mission |

The default rollback after Rules lockdown is **not** to reopen generic
commercial writes. Keep Rules locked and return the application to
disabled/local-only mode until trusted service recovery. Reopening previous
Rules requires a separate owner-approved emergency decision with documented
partial-state risk.

## Deployment Boundaries

- Firebase target: `abonibal-erp-test` only.
- Production: frozen; a separate production mission, backup, migration/cutover
  audit, owner approval, and rollback plan are required.
- App Check Console changes, Functions deployment, Rules deployment, Hosting
  deployment, and activation are all outside V1-SYNC-007IA.
