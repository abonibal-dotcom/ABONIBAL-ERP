# Timezone Change and Numbering Boundary

## Allocation Capture

The numbering factory composes the real Firebase Admin timezone provider with
`CanonicalDocumentNumberAllocationService`. For each new command:

1. The provider reads and validates one account timezone record.
2. The service captures that timezone value.
3. Business date is derived from the injected trusted clock in that timezone.
4. The allocation transaction persists timezone, business date, sequence,
   document number, and allocation checksum together.

The request has no authoritative timezone, date, sequence, or server timestamp
field. Browser locale, device timezone, host timezone, and
`Config.store.timezone` cannot affect trusted allocation.

## Change Semantics

A timezone update affects future commands only.

Existing allocations retain their original:

- Timezone.
- Business date.
- Document number.
- Sequence.
- Allocation checksum.

Exact retry resolves the existing command-bound allocation and returns the
original proof even if the canonical account timezone has changed.

The validated provider value is immutable within one allocation call. A proof
cannot combine a business date from one timezone with a different persisted
timezone.

## Validation Scenario

The unit and Emulator suites allocate command A under `Europe/Istanbul`, update
the synthetic account to `Asia/Dubai`, retry command A, and allocate command B.

- Command A retry returns the original number, date, and timezone.
- Command B uses the new timezone.
- Counter history is not rewritten.
- Existing documents are not renumbered.

No account scan, timezone auto-seeding, document mutation, migration, or
backfill occurs.
