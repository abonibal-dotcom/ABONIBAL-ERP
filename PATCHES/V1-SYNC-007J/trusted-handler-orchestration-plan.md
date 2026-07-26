# V1-SYNC-007J Trusted Handler Orchestration Plan

## Shared Entry Boundary

All three future commands enter through the same callable security and receipt
foundation:

1. Validate Firebase Auth.
2. Validate App Check.
3. Resolve the logical account from the request and verify explicit account
   membership. Firebase UID is membership identity only.
4. Validate the command envelope and canonical checksum.
5. Resolve an exact registered command handler.
6. Claim or recover the command receipt.
7. Execute the handler under the bounded processing lease.

No browser business command is replayed by pull or receipt recovery.

## Trusted Invoice Issue

Recommended internal sequence:

1. Read and validate canonical draft Invoice ID, account, revision, checksum,
   stable lines, totals, and snapshots.
2. Verify the issue command identity `invoice-issue-{invoiceId}`.
3. Transactionally reserve every Product quantity at the common
   `commercialInventoryAuthority` root.
4. Reject the entire command if any Product lacks approved availability.
5. Read the canonical account timezone and allocate the Invoice number using
   the existing command-bound numbering service.
6. Build the immutable issued Invoice and deterministic `sale_deduction`
   movements.
7. Validate all member checksums and reservation evidence.
8. Atomically publish issued Invoice, all movements, accepted receipt,
   commercial marker, reservation commit, and projection evidence.
9. Return a safe accepted receipt summary.

If publication fails after reservation, the command remains recoverable under
the same receipt and reservation. Exact retry resumes; it never reserves or
deducts twice.

## Trusted Invoice Cancellation

Recommended sequence:

1. Validate the canonical issued Invoice, revision/checksum, and cancellation
   command identity.
2. Inspect canonical Return records, Return receipts, allocation reservations,
   commits, and publication markers through trusted readers.
3. Retryably block if a Return is processing or committed but not published.
4. Reject if any Return is executed/published.
5. Establish the cancellation barrier and reserve the full restoration under
   the common authority root only after proving committed returned quantity is
   zero.
6. Build the immutable cancelled Invoice and deterministic cancellation
   `sale_return` movements.
7. Atomically publish the cancelled Invoice, movements, accepted receipt,
   commercial marker, cancellation evidence, and projection changes.
8. Return the safe accepted receipt.

No Return record is deleted or rewritten. A quiescent recorded Return becomes
non-executable once the canonical Invoice is cancelled.

## Trusted InvoiceReturn Execution

Recommended final composition preserves the foundations already implemented:

1. Validate canonical recorded Return and issued Invoice.
2. Validate command, Return revision/checksum, stable lines, and relationship.
3. Reserve all Return lines in the existing canonical per-Invoice allocation
   transaction.
4. Read the canonical timezone and allocate the Return number.
5. Commit the exact Return allocation.
6. Build the executed Return and deterministic `sale_return` movements.
7. Include positive inventory projection evidence in the publication plan.
8. Atomically publish executed Return, all movements, accepted receipt,
   Return allocation commit, inventory evidence, and commercial marker.
9. Return a safe accepted receipt.

Return execution checks the Invoice cancellation barrier before reservation.
Cancellation checks processing/committed Return evidence before its own
reservation. They cannot both win.

## Atomicity and Visibility

The final account-root multi-location update is the publication boundary.
Processing reservations are intentionally visible as pending evidence, but no
issued/cancelled/executed commercial result is accepted until all final members
and the marker are published.

The projection availability debit is reserved before publication. Publication
does not debit it again; it converts reserved evidence to committed movement
evidence.

## Handler Registration Strategy

Recommended strategy:

- implement and test internal issue, cancellation, and Return execution
  services in separate missions;
- keep runtime operational registration at zero during those missions;
- register all three exact handlers together in one integration mission;
- keep active mode feature-disabled;
- deploy Functions only after App Check, timezone, bootstrap, Rules, rollback,
  and TEST validation gates are ready.

Partial deployed commercial authority is forbidden.

Expected exact command types:

- `invoice.issue`
- `invoice.cancel`
- `invoiceReturn.execute`

## Browser Gateway

### Active Mode

- Submit one trusted command request.
- Do not transition the local commercial record to its final state first.
- Do not create commercial StockMovements in the browser.
- Show a pending state bound to command ID.
- Poll/lookup the safe receipt and pull accepted canonical state.
- On rejection, keep the draft/recorded local state and show the stable error.
- On conflict, preserve evidence and require resolution.

### Disabled Mode

- Retain current local issue, cancellation, and Return execution behavior.
- Retain local durable-group recovery.
- Do not require Firebase or Functions.
- Do not migrate or upload data as part of a command.

## Existing Durable Groups

Recommendation for active mode: **do not create local commercial mutation
groups**. Create only the trusted command request/pending receipt state.

Disabled mode remains the sole authority for existing local durable groups.
Legacy active-mode groups must be quarantined during migration; they are not
auto-dispatched or converted. This prevents two authorities from applying the
same commercial command.

## Missing Configuration Errors

Internal handler implementation is safe before external provisioning if it
fails closed:

- missing timezone -> stable configuration error;
- invalid timezone -> stable configuration error;
- App Check absent/invalid at callable -> denied;
- missing membership -> denied;
- unavailable bootstrap/cutover marker -> command disabled.

Registration and deployment are separate decisions from implementation.
