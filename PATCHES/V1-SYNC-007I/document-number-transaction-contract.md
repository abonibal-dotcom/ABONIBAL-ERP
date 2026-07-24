# Document Number Transaction Contract

`FirebaseDocumentNumberAllocationRepository` executes one RTDB transaction at:

`accounts/{accountId}/documentNumberAllocations/{documentType}`

The evaluator validates the complete existing subtree before writing. It
rejects malformed identity, schema, dates, zones, sequences, duplicate stored
numbers or day sequences, invalid checksums, and a `lastSequence` inconsistent
with persisted allocations.

Within the transaction:

1. An exact `allocations/{commandId}` match returns without a write.
2. A changed identity or request checksum returns conflict.
3. A new command increments only its account/type/day counter.
4. Counter state and immutable allocation evidence are persisted together.
5. The root revision increments exactly once.

Formatting uses a minimum four-digit sequence and never wraps. Sequence `10000`
is rendered in full. Invoice and InvoiceReturn counters are independent.

No repair, reset, overwrite, decrement, or number recycling is performed on
corrupt or conflicting state.
