# Security and Emulator Validation

Firebase Database Emulator used project identifier `abonibal-erp-test`; no live
Firebase target was contacted.

Results:

- Admin trusted allocation transaction: PASS.
- Two concurrent Invoice allocations: unique and contiguous.
- Twenty concurrent allocations: 20 stored allocations and 20 unique numbers;
  `lastSequence = 20`.
- Concurrent exact retry: one allocation and one increment.
- Concurrent conflicting retry: one allocation and one conflict.
- Invoice/InvoiceReturn counter isolation: PASS.
- Cross-account state isolation: PASS.
- Exact retry after midnight: original number retained.
- Allocator proof accepted by V1-SYNC-007H validator: PASS.
- Own-member direct allocation write: DENIED.
- Foreign-account direct write: DENIED.
- Unauthenticated direct write: DENIED.

Existing account-level rules allow an authorized member to read its account
subtree; this mission required and proved client write denial. Database Rules
were not modified or deployed.

Synthetic Emulator state was cleared. Operational live RTDB writes/listeners:
`0 / 0`.
