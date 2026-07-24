# Commercial StockMovement Authority Analysis

## Current Contract

Every StockMovement uses the same browser operation route:

`stockMovements:append`

The browser capability registry and transport registry both register that
generic route. The RTDB rule allows an authenticated account member to create
an absent record under:

`accounts/{accountId}/stockMovements/{movementId}`

The rule enforces account/path identity, append-only creation, envelope shape,
revision `1`, immutable metadata, and required fields. It only requires
`data/type` to be a non-empty string. It does not restrict movement type.

Therefore an ordinary member can directly create `sale_deduction`,
`sale_return`, or another fabricated non-empty type if the envelope is
otherwise valid.

## Type Matrix

| Type | Current source | Group | Current browser write | Commercial trusted effect | Recommended client authority |
| --- | --- | --- | --- | --- | --- |
| `opening_balance` | Product opening group and Inventory UI | Product create group or single | Allowed by generic append | No | Allow only specific validated opening route |
| `manual_adjustment` | Inventory UI / `InventoryService` | Single | Allowed | No | Allow only specific manual route |
| `purchase_receipt` | No operational producer found | None | Rules/transport would allow | Yes, reserved | Deny until trusted Purchase integration |
| `sale_deduction` | Invoice issue services | Invoice + N movements | Allowed | Yes | Trusted-only |
| `sale_return` | Invoice cancellation and Return execution | Commercial + N movements | Allowed | Yes | Trusted-only |
| `purchase_return` | No operational producer found | None | Rules/transport would allow | Yes, reserved | Deny until trusted Purchase integration |
| `correction` | Programmatic `InventoryService`; no current UI option | Single | Allowed | Privileged inventory action | Specific privileged route only |
| `void` | Legacy compatibility type; no current creator found | None | Rules/transport would allow | Obsolete for new writes | Deny new writes |
| `reversal` | `InventoryService.reverseMovement` | Single | Allowed | Controlled correction | Specific deterministic reversal route |

No StockMovement `transfer` type exists.

The Inventory page exposes only `opening_balance` and `manual_adjustment`.
Generic reversal is limited to opening, manual adjustment, and correction
movements. Purchases currently have no inventory integration.

## Commercial Sources

- Invoice issue creates deterministic `sale_deduction` records through
  `IssueInvoiceDurableCommandService`.
- Invoice cancellation creates deterministic `sale_return` records through
  `CancelInvoiceDurableCommandService`.
- InvoiceReturn execution creates deterministic `sale_return` records through
  `ExecuteInvoiceReturnDurableCommandService`.
- Active mode currently builds generic StockMovement append members for all
  three groups.

Issue and cancellation groups are browser cloud-capable. Return execution is
currently cloud-blocked because its exact execution capability/transport is
absent.

## Recommended Authority Split

Use a combination of type denial, mutation-specific routes, browser capability
removal, and trusted Admin publication:

1. Replace generic browser append with exact `cloudAction` routes.
2. Keep browser routes only for explicitly approved non-commercial actions,
   such as `openingStock`, `manualAdjustment`, and `reversal`.
3. Do not register trusted commercial routes in the browser capability or
   transport registries.
4. Deny direct client writes where `data/type` is `sale_deduction` or
   `sale_return`; also deny reserved purchase and legacy void types until their
   authority is designed.
5. Publish commercial movements only from validated trusted handlers through
   Admin SDK atomic publication.

Possible internal trusted actions are `trustedInvoiceIssue`,
`trustedInvoiceCancellation`, and `trustedReturnExecution`, but these are
server-side semantics, not browser routes.

Metadata such as `referenceType`, `source`, command ID, or a `trusted` flag is
client-spoofable under current Rules and must not grant authority. Rules can
reliably distinguish the protected types at `newData.child('data/type')`.
Admin SDK bypasses Rules, so trusted code must independently validate account,
path, identity, checksum, lifecycle, and publication membership.

## Immediate Lockdown Hazard

- Invoice issue: Invoice sequence 1 may be acknowledged, then
  `sale_deduction` is denied. The group remains stuck and cloud inventory is
  incomplete.
- Invoice cancellation: cancelled Invoice may be acknowledged, then
  `sale_return` is denied. The group remains stuck and cloud inventory is
  incomplete.
- InvoiceReturn execution: currently blocked before dispatch, but a future
  execute capability would hit the same hazard.

Rules lockdown must therefore also remove direct client Invoice issue/cancel
transitions and follow trusted handlers and browser routing. The three
commercial commands should move together before both commercial movement
types are locked.

## Mode Contract

Disabled mode remains local-only: current issue, cancellation, Return
execution, and local StockMovements continue without Firebase.

Future active mode is trusted-first: the browser submits one command request,
does not apply final commercial state or movements before acceptance, and
pulls only the committed trusted result into cache.
