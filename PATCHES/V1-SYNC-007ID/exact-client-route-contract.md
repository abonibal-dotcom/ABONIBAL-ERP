# Exact Client Route Contract

## Registered Browser Routes

- `stockMovements:append:openingBalance`
- `stockMovements:append:manualAdjustment`
- `stockMovements:append:reversal`

`Container` registers both capability and transport by exact route. The
generic runtime route `stockMovements:append` is absent.

## Validation

The durable operation builder fixes `cloudAction` at capture time. The
authority validator requires the expected movement type and reference:

- `openingBalance` requires `opening_balance` and `opening_balance`.
- `manualAdjustment` requires `manual_adjustment` and `manual`.
- `reversal` requires `reversal`, `movement_reversal`, and the deterministic
  original-movement reference.

The browser transport revalidates the operation before its first network
read or write. Missing action, trusted action, unknown action, or action/type
mismatch is denied.

## Repository Boundary

The sync-aware generic repository builds client-authorized operations only.
Passing `sale_deduction` or `sale_return` through that API raises
`TRUSTED_COMMERCIAL_MOVEMENT_REQUIRED` before outbox capture.

Default `SyncMode` remains `disabled`; local-only behavior remains unchanged.
