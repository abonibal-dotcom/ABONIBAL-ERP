# Trusted Timezone Provider Contract

## Components

- Record and transaction evaluator:
  `AccountBusinessTimezoneRecord`.
- Repository port:
  `AccountBusinessTimezoneRepository`.
- Firebase Admin repository:
  `FirebaseAccountBusinessTimezoneRepository`.
- Trusted reader:
  `FirebaseAccountBusinessTimezoneProvider`.
- Numbering composition:
  `createCanonicalDocumentNumberAllocationService`.

No operational timezone update service, callable, commercial handler, or
runtime handler registration was added.

## Provider Behavior

The provider receives one logical `accountId`, reads exactly
`accounts/{accountId}/settings/businessTimezone`, and validates:

1. Account ID and path safety.
2. Schema version.
3. Record account ID equality.
4. Positive revision.
5. Trusted timestamps.
6. Exact IANA timezone syntax and runtime validity.
7. Request checksum.
8. Canonical record checksum.

Only the validated timezone string is returned to
`CanonicalDocumentNumberAllocationService`. The provider never imports browser
configuration, reads `Config.store.timezone`, derives account identity from
Firebase UID, or accepts caller timezone/date values.

## IANA Validation

The validator accepts `UTC` or a slash-qualified IANA name and then verifies it
with `Intl.DateTimeFormat`. It rejects whitespace rewriting, unknown zones,
malformed names, and standalone abbreviations such as `TRT`, `EET`, and
`GMT+3`.

Tests cover `Europe/Istanbul`, `Asia/Dubai`, and `UTC`. Functions target Node
22, but this mission's local run used Node 24.18.0; a real Node 22 proof remains
assigned to V1-SYNC-007IC.

## Trusted Bootstrap Repository

`setForTrustedBootstrap` is an internal Admin repository primitive used only
by synthetic unit/Emulator tests and future explicitly authorized bootstrap.
It is not an authorization boundary and is not exposed by a callable.

The repository performs revision/CAS evaluation in an RTDB transaction and
does not convert a missing update baseline into create. No live TEST record was
written.
