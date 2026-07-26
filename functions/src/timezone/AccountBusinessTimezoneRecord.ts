import {
    AccountBusinessTimezoneConfigurationError,
    requireValidIanaTimezone
} from "../numbering/AccountBusinessTimezoneProvider.js";
import {
    canonicalChecksum,
    normalizeJsonObject
} from "../trusted/CanonicalJson.js";

export const ACCOUNT_BUSINESS_TIMEZONE_SCHEMA_VERSION = 1 as const;

export interface AccountBusinessTimezoneRecord {
    schemaVersion: typeof ACCOUNT_BUSINESS_TIMEZONE_SCHEMA_VERSION;
    accountId: string;
    timezone: string;
    revision: number;
    createdAt: number;
    updatedAt: number;
    sourceCommandId: string;
    requestChecksum: string;
    checksum: string;
}

export interface SetAccountBusinessTimezoneInput {
    accountId: string;
    timezone: string;
    expectedRevision: number;
    sourceCommandId: string;
    requestChecksum: string;
    now: number;
}

export type SetAccountBusinessTimezoneResult =
    | {
        kind: "created" | "updated" | "exactMatch";
        record: AccountBusinessTimezoneRecord;
    }
    | {
        kind: "conflict";
        code:
            | "ACCOUNT_BUSINESS_TIMEZONE_REVISION_CONFLICT"
            | "ACCOUNT_BUSINESS_TIMEZONE_COMMAND_CONFLICT"
            | "ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT";
    };

export interface AccountBusinessTimezoneEvaluation {
    nextRecord: AccountBusinessTimezoneRecord | null;
    result: SetAccountBusinessTimezoneResult;
}

export function accountBusinessTimezonePath(accountId: string): string {
    return `accounts/${requireKeySafeText(accountId, "accountId")}`
        + "/settings/businessTimezone";
}

export function calculateAccountBusinessTimezoneRequestChecksum(input: {
    accountId: string;
    timezone: string;
    sourceCommandId: string;
}): string {
    return canonicalChecksum(normalizeJsonObject({
        schemaVersion: ACCOUNT_BUSINESS_TIMEZONE_SCHEMA_VERSION,
        accountId: requireKeySafeText(input.accountId, "accountId"),
        timezone: requireCanonicalTimezone(input.timezone),
        sourceCommandId: requireKeySafeText(
            input.sourceCommandId,
            "sourceCommandId"
        )
    }));
}

export function calculateAccountBusinessTimezoneRecordChecksum(
    record: Omit<AccountBusinessTimezoneRecord, "checksum">
): string {
    return canonicalChecksum(normalizeJsonObject(record));
}

export function parseAccountBusinessTimezoneRecord(
    value: unknown,
    expectedAccountId?: string
): AccountBusinessTimezoneRecord {
    if (!isObject(value)) {
        throw stateConflict();
    }

    const candidate = value as Partial<AccountBusinessTimezoneRecord>;
    if (
        candidate.schemaVersion !== ACCOUNT_BUSINESS_TIMEZONE_SCHEMA_VERSION
        || !isKeySafeText(candidate.accountId)
        || !isPositiveInteger(candidate.revision)
        || !isTrustedTimestamp(candidate.createdAt)
        || !isTrustedTimestamp(candidate.updatedAt)
        || candidate.updatedAt < candidate.createdAt
        || !isKeySafeText(candidate.sourceCommandId)
        || !isChecksum(candidate.requestChecksum)
        || !isChecksum(candidate.checksum)
    ) {
        throw stateConflict();
    }

    if (
        expectedAccountId !== undefined
        && candidate.accountId !== requireKeySafeText(
            expectedAccountId,
            "accountId"
        )
    ) {
        throw stateConflict();
    }

    if (typeof candidate.timezone !== "string") {
        throw invalidTimezone();
    }
    const timezone = requireCanonicalTimezone(candidate.timezone);
    const expectedRequestChecksum =
        calculateAccountBusinessTimezoneRequestChecksum({
            accountId: candidate.accountId,
            timezone,
            sourceCommandId: candidate.sourceCommandId
        });
    if (candidate.requestChecksum !== expectedRequestChecksum) {
        throw stateConflict();
    }

    const withoutChecksum = {
        schemaVersion: candidate.schemaVersion,
        accountId: candidate.accountId,
        timezone,
        revision: candidate.revision,
        createdAt: candidate.createdAt,
        updatedAt: candidate.updatedAt,
        sourceCommandId: candidate.sourceCommandId,
        requestChecksum: candidate.requestChecksum
    };
    if (
        candidate.checksum
        !== calculateAccountBusinessTimezoneRecordChecksum(withoutChecksum)
    ) {
        throw stateConflict();
    }

    return { ...withoutChecksum, checksum: candidate.checksum };
}

export function evaluateAccountBusinessTimezoneTransaction(
    currentValue: unknown,
    input: SetAccountBusinessTimezoneInput
): AccountBusinessTimezoneEvaluation {
    const normalized = normalizeSetInput(input);

    if (currentValue === null || currentValue === undefined) {
        if (normalized.expectedRevision !== 0) {
            return conflict("ACCOUNT_BUSINESS_TIMEZONE_REVISION_CONFLICT");
        }
        const record = buildRecord(normalized, 1, normalized.now);
        return {
            nextRecord: record,
            result: { kind: "created", record }
        };
    }

    let current: AccountBusinessTimezoneRecord;
    try {
        current = parseAccountBusinessTimezoneRecord(
            currentValue,
            normalized.accountId
        );
    } catch {
        return conflict("ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT");
    }

    if (current.sourceCommandId === normalized.sourceCommandId) {
        if (
            current.requestChecksum === normalized.requestChecksum
            && current.timezone === normalized.timezone
        ) {
            return {
                nextRecord: null,
                result: { kind: "exactMatch", record: current }
            };
        }
        return conflict("ACCOUNT_BUSINESS_TIMEZONE_COMMAND_CONFLICT");
    }

    if (current.revision !== normalized.expectedRevision) {
        return conflict("ACCOUNT_BUSINESS_TIMEZONE_REVISION_CONFLICT");
    }

    const record = buildRecord(
        normalized,
        current.revision + 1,
        current.createdAt
    );
    return {
        nextRecord: record,
        result: { kind: "updated", record }
    };
}

function normalizeSetInput(
    input: SetAccountBusinessTimezoneInput
): SetAccountBusinessTimezoneInput {
    const accountId = requireKeySafeText(input.accountId, "accountId");
    const timezone = requireCanonicalTimezone(input.timezone);
    const sourceCommandId = requireKeySafeText(
        input.sourceCommandId,
        "sourceCommandId"
    );
    if (
        !Number.isSafeInteger(input.expectedRevision)
        || input.expectedRevision < 0
        || !isTrustedTimestamp(input.now)
    ) {
        throw stateConflict();
    }

    const expectedRequestChecksum =
        calculateAccountBusinessTimezoneRequestChecksum({
            accountId,
            timezone,
            sourceCommandId
        });
    if (input.requestChecksum !== expectedRequestChecksum) {
        throw stateConflict();
    }

    return {
        accountId,
        timezone,
        expectedRevision: input.expectedRevision,
        sourceCommandId,
        requestChecksum: input.requestChecksum,
        now: input.now
    };
}

function buildRecord(
    input: SetAccountBusinessTimezoneInput,
    revision: number,
    createdAt: number
): AccountBusinessTimezoneRecord {
    const record = {
        schemaVersion: ACCOUNT_BUSINESS_TIMEZONE_SCHEMA_VERSION,
        accountId: input.accountId,
        timezone: input.timezone,
        revision,
        createdAt,
        updatedAt: input.now,
        sourceCommandId: input.sourceCommandId,
        requestChecksum: input.requestChecksum
    };
    return {
        ...record,
        checksum: calculateAccountBusinessTimezoneRecordChecksum(record)
    };
}

function requireCanonicalTimezone(value: string): string {
    if (value !== value.trim()) {
        throw invalidTimezone();
    }
    return requireValidIanaTimezone(value);
}

function requireKeySafeText(value: string, field: string): string {
    if (!isKeySafeText(value)) {
        throw new Error(`${field} is invalid.`);
    }
    return value;
}

function isKeySafeText(value: unknown): value is string {
    return typeof value === "string"
        && value.length > 0
        && value === value.trim()
        && !/[.#$\[\]\/]/.test(value);
}

function isPositiveInteger(value: unknown): value is number {
    return Number.isSafeInteger(value) && Number(value) > 0;
}

function isTrustedTimestamp(value: unknown): value is number {
    return typeof value === "number"
        && Number.isFinite(value)
        && value >= 0;
}

function isChecksum(value: unknown): value is string {
    return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function isObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function conflict(
    code: Extract<SetAccountBusinessTimezoneResult, { kind: "conflict" }>["code"]
): AccountBusinessTimezoneEvaluation {
    return { nextRecord: null, result: { kind: "conflict", code } };
}

function invalidTimezone(): AccountBusinessTimezoneConfigurationError {
    return new AccountBusinessTimezoneConfigurationError(
        "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
    );
}

function stateConflict(): AccountBusinessTimezoneConfigurationError {
    return new AccountBusinessTimezoneConfigurationError(
        "ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT"
    );
}
