# Business Date and Timezone Contract

## Trusted Inputs

The business date is derived from a trusted server clock and an explicit
account-scoped IANA timezone. A request cannot supply `allocatedAt`,
`businessDate`, `timezone`, or `sequence`.

`AccountBusinessTimezoneProvider` is injected into the allocator. Missing and
invalid values are rejected as `ACCOUNT_BUSINESS_TIMEZONE_REQUIRED` and
`ACCOUNT_BUSINESS_TIMEZONE_INVALID`; there is no browser locale, device clock,
UTC, Firebase UID, or hardcoded timezone fallback.

## Configuration Gate

No deployable canonical account business-timezone source currently exists in
the repository. V1-SYNC-007I therefore supplies the strict provider interface
and synthetic test providers only.

**ACCOUNT BUSINESS TIMEZONE CONFIGURATION GATE:** before operational handler
registration, a trusted account-scoped configuration source must implement the
provider and prove authorization, persistence, and invalid-value handling.

The foundation is locally validated but is not operationally ready.

## Date Rules

Dates use `YYYYMMDD`. Tests cover UTC/account date differences, both sides of
midnight, a DST transition, missing/invalid zones, and exact retry after a date
rollover. A retry returns the originally persisted date and timezone.
