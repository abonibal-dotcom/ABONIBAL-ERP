# V1-SYNC-007IA Decision Record

All recommendations are **OWNER APPROVAL REQUIRED**. None is implemented by
this mission.

## TRUSTGATE-DEC-001 - Canonical Account Timezone Path

Recommendation: use the revisioned trusted configuration record
`accounts/{accountId}/settings/businessTimezone` plus append-only settings
audit events.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-002 - Timezone Update Authority

Recommendation: allow updates only through an owner/admin-authorized trusted
command. Deny direct ordinary-client writes and self-provisioning.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-003 - Missing/Invalid Timezone Policy

Recommendation: block the commercial command with explicit required/invalid
errors. Do not use UTC, device locale, UID, or a hardcoded fallback.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-004 - Timezone Capture During Processing

Recommendation: capture timezone and revision at claim/allocation; persist them
in proof. Changes affect future commands only and exact retry reuses proof.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-005 - App Check Provider and Browser Initialization

Recommendation: use reCAPTCHA Enterprise on the TEST web app and initialize App
Check with auto-refresh immediately after Firebase App and before Functions.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-006 - App Check TEST Deployment Gate

Recommendation: require Console registration plus valid, missing, and invalid
request evidence before operational Functions deployment.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-007 - App Check Emulator/Debug Policy

Recommendation: isolate debug tokens to explicit local development, never
commit/log/persist them, and use emulator verified contexts for automation.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-008 - Commercial StockMovement Classification

Recommendation: classify `sale_deduction` and `sale_return` as trusted
commercial effects. Treat reserved purchase types as non-client until designed.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-009 - Ordinary-Client StockMovement Authority

Recommendation: ordinary clients may use only exact approved routes for
opening stock, manual adjustment, and deterministic reversal. Deny generic
append.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-010 - Trusted Commercial StockMovement Authority

Recommendation: publish commercial movements only through validated Admin SDK
atomic publication; never grant authority from client-written metadata.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-011 - Browser Capability/Transport Removal

Recommendation: replace generic `stockMovements:append` registration with
specific non-commercial actions and register no trusted commercial action in
the browser.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-012 - Disabled Versus Active Routing

Recommendation: retain existing local commands in disabled mode. In active
mode, route one request through a dedicated trusted command gateway and apply
only accepted committed results.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-013 - Invoice Issue Trusted Migration Timing

Recommendation: move Invoice issue to trusted execution before denying direct
`sale_deduction` and before active multi-device enablement.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-014 - Invoice Cancellation Trusted Migration Timing

Recommendation: move cancellation with its `sale_return` effects in the same
trusted rollout as issue and Return execution.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-015 - InvoiceReturn Execution Trusted Migration Timing

Recommendation: move Return execution with issue/cancellation; do not enable
its execute capability independently.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-016 - Database Rules Lockdown Sequencing

Recommendation: after Functions and trusted browser gateway are deployed and
active mode remains disabled, atomically deny direct commercial movements and
direct client commercial lifecycle transitions, then run controlled TEST.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-017 - Node.js 22 Validation Strategy

Recommendation: add repeatable CI pinned to Node 22 LTS and run frozen install,
Functions build, unit tests, and emulator suites before deployment.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-018 - TEST Deployment Order

Recommendation: timezone foundation, App Check browser and Node proof, all
trusted handlers, browser gateway/authority split, Functions, browser, Rules
lockdown, then controlled activation.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-019 - Rollback Strategy

Recommendation: on failure disable active mode and keep commercial Rules
locked; fall back to explicit local-only behavior. Do not reopen generic writes
as the default rollback.

Status: OWNER APPROVAL REQUIRED

## TRUSTGATE-DEC-020 - Roadmap and Cutover Gates

Recommendation: execute 007IB, 007IC, 007ID, 007J, and 007K in order. Keep
cutover blocked until V1-SYNC-009 migration evidence and explicit owner
approval.

Status: OWNER APPROVAL REQUIRED
