# V1-SYNC-007J Cross-Command Concurrency Matrix

The matrix describes the recommended trusted behavior. It is not implemented
by this documentation mission.

| Scenario | Trusted boundary and durable evidence | Result and retry | Inventory/visibility |
| --- | --- | --- | --- |
| 1. Two devices issue the same Invoice | Receipt command identity, Invoice revision/checksum, one sale reservation | One wins; exact request returns same receipt, changed request conflicts | One set of deductions |
| 2. Two Invoices sell the same Product | One transaction on account commercial inventory authority | Accept only combinations within available stock; loser rejected | No negative commercial availability |
| 3. Issue and manual adjustment | Both must use same projection authority before active cutover | Transaction order decides; stale command retries/revalidates | Movement and projection evidence stay aligned |
| 4. Issue and reversal | Both must use same projection authority | Transaction order decides; floor policy enforced | No client-side race around available stock |
| 5. Return execution and cancellation | Shared Invoice coordination and Return allocation state | One wins; processing Return blocks cancellation; cancellation blocks new Return | Never restore both Return and full cancellation |
| 6. Two Return executions for one Invoice | Existing per-Invoice canonical allocation transaction plus coordination barrier | Valid cumulative quantity accepted; excess rejected; exact retry idempotent | One movement per accepted Return line |
| 7. Cancellation and Return recorded create/update | Recorded mutation has no inventory effect; cancellation barrier controls future execute | Quiescent recorded Return may persist; execute after cancel rejected | No Return movement |
| 8. Cancellation exact retry | Receipt, cancellation command ID, marker, and deterministic movement IDs | Same result; changed reason/payload conflicts | Zero duplicate restoration |
| 9. Issue timeout after number allocation | Number allocation evidence plus processing receipt and reservation | Resume same command; never allocate a second number for exact retry | No publication claim until full commit |
| 10. Issue publication succeeds, caller times out | Accepted receipt and commercial marker in atomic publication | Lookup/exact retry returns accepted result | One visible Invoice and movement set |
| 11. Return allocation committed, cancellation starts | Return commit is a cancellation barrier | Cancellation retryably blocked until Return publication recovers | No cancellation movement while Return is incomplete |
| 12. App Check/Auth/membership revoked during command | Security checked before claim; publication uses bounded trusted lease and durable identity | New calls denied; claimed command follows explicit recovery policy, never client authority | No duplicate; operator-visible processing if interrupted |
| 13. Timezone changes during issue | Number allocation captures canonical timezone record revision/checksum | Exact retry retains original allocation | Document identity remains stable |
| 14. Partial/corrupt commercial group exists | Marker/member checksums and projection evidence | Conflict; no silent repair or overwrite | No remaining member published blindly |
| 15. Second-device bootstrap during processing | Snapshot includes processing receipt/reservation and bootstrap checkpoint | Device shows pending; it does not replay business commands | Final state arrives by trusted pull/receipt |

## Detailed Acceptance Rules

### Same Invoice, Different Devices

Invoice CAS and command ID solve this case only when both requests target the
same Invoice revision. The losing request receives exact match or conflict; it
must not create a second group under a random identity.

### Different Invoices, Same Product

Only the common availability transaction solves this case. Invoice CAS,
movement identity, and receipt idempotency do not share a contention key.

### Non-Commercial Inventory Commands

Manual adjustment, reversal, and opening stock cannot remain independent
client publications in active canonical mode. If they are not yet routed
through the projection authority, commercial activation remains blocked.

### Cancellation and Return

The Return allocation state has priority while processing or committed. There
is no client cancellation of a reservation. Trusted recovery completes or
surfaces conflict before cancellation can proceed.

### Security Revocation

Auth, App Check, and membership are request-entry gates. Revocation after a
trusted command has durably claimed processing must not make the command
non-idempotent. Recovery must use the stored account/command evidence, bounded
lease, and Admin authority. No later caller can change account identity.

### Corruption

Checksum, immutable member, projection, allocation, or marker mismatch is a
terminal conflict requiring investigation. Automatic reconstruction from
client cache is forbidden.
