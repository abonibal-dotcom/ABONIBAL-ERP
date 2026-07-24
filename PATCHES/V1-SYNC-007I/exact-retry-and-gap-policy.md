# Exact Retry and Gap Policy

An allocation identity consists of account, command ID/type, document type,
target ID, and request checksum.

An exact retry returns the same business date, timezone, sequence, document
number, timestamp, and allocation checksum. It adds no allocation, sequence
increment, or root revision. This remains true after timeout, restart,
concurrent duplicate submission, clock movement, and date rollover.

Reuse of a command identity with changed request identity returns
`DOCUMENT_NUMBER_ALLOCATION_CONFLICT`. It does not overwrite evidence or issue
a second number.

Allocated numbers are never returned to a pool. If a later workflow does not
publish, trusted recovery must resume the same command. Administrative
resolution can therefore leave a gap.

- Duplicate-free numbering: guaranteed within the trusted transaction contract.
- Gap-free numbering: not guaranteed.
- Counter decrement or automatic number reuse: forbidden.
