# Client Access Emulator Validation

## Existing Rules

Database Rules were inspected and not modified.

There is no child write rule for `settings/businessTimezone`; the root default
write denial therefore applies.

The account root currently grants reads to authenticated members through:

`accountMembers/{accountId}/{auth.uid} = true`

Consequently, a member may read its own timezone record, while foreign and
unauthenticated reads remain denied. This mission does not broaden that access.

## Emulator Results

| Scenario | Result |
| --- | --- |
| Admin synthetic create | PASS |
| Admin provider read | PASS |
| Admin revision/CAS update | PASS |
| Admin exact retry | PASS |
| Admin stale revision | CONFLICT |
| Own-account member direct read | ALLOWED |
| Own-account member direct write | DENIED |
| Foreign-account member write | DENIED |
| Unauthenticated write | DENIED |
| Unauthenticated read | DENIED |
| Missing setting | BLOCKED |
| Invalid IANA setting | BLOCKED |
| Corrupt checksum | STATE CONFLICT |
| Number allocation with configured setting | PASS |
| Number allocation without setting | BLOCKED |
| Retry after timezone change | SAME PRIOR ALLOCATION |

All IDs and records were synthetic. Tests ran against the local RTDB Emulator
for `abonibal-erp-test`.

Operational live RTDB writes: `0`.

Database Rules deployment: `NO`.

Production touched: `NO`.
