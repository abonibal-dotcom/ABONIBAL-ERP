import {
    canonicalChecksum,
    normalizeJsonObject
} from "../trusted/CanonicalJson.js";
import {
    deriveBusinessDate
} from "./AccountBusinessTimezoneProvider.js";
import {
    formatCanonicalDocumentNumber
} from "./CanonicalDocumentNumberFormatter.js";
import type {
    AllocateDocumentNumberRequest,
    CanonicalDocumentCommandType,
    CanonicalDocumentNumberAllocation,
    CanonicalDocumentType,
    DocumentNumberAllocationResult,
    DocumentNumberAllocationState,
    DocumentNumberAllocationTransactionInput,
    DocumentNumberDayState
} from "./DocumentNumberTypes.js";

export type DocumentNumberAllocationEvaluation = {
    nextState: DocumentNumberAllocationState | null;
    result: DocumentNumberAllocationResult;
};

export function evaluateDocumentNumberAllocationTransaction(
    currentValue: unknown,
    input: DocumentNumberAllocationTransactionInput
): DocumentNumberAllocationEvaluation {
    const requestError = validateRequest(input.request);
    if (requestError) {
        return rejected(requestError);
    }
    if (
        !isBusinessDate(input.businessDate)
        || !isTimezone(input.timezone)
        || !Number.isFinite(input.now)
        || input.now < 0
        || deriveBusinessDate(input.now, input.timezone) !== input.businessDate
    ) {
        return rejected("INVALID_DOCUMENT_NUMBER_REQUEST");
    }

    if (currentValue === null || currentValue === undefined) {
        const allocation = buildAllocation(input, 1);
        const nextState: DocumentNumberAllocationState = {
            schemaVersion: 1,
            accountId: input.request.accountId,
            documentType: input.request.documentType,
            revision: 1,
            days: { [input.businessDate]: { lastSequence: 1 } },
            allocations: { [input.request.commandId]: allocation }
        };
        return allocated(nextState, allocation);
    }

    const current = parseDocumentNumberAllocationState(currentValue);
    if (
        !current
        || current.accountId !== input.request.accountId
        || current.documentType !== input.request.documentType
    ) {
        return conflict("DOCUMENT_NUMBER_STATE_CONFLICT");
    }

    const existing = current.allocations[input.request.commandId];
    if (existing) {
        return sameRequestIdentity(existing, input.request)
            ? {
                nextState: null,
                result: {
                    kind: "exactMatch",
                    allocationRevision: current.revision,
                    allocation: existing
                }
            }
            : conflict("DOCUMENT_NUMBER_ALLOCATION_CONFLICT");
    }

    const currentDay = current.days[input.businessDate];
    const nextSequence = (currentDay?.lastSequence ?? 0) + 1;
    if (!Number.isSafeInteger(nextSequence) || nextSequence <= 0) {
        return conflict("DOCUMENT_NUMBER_STATE_CONFLICT");
    }
    const allocation = buildAllocation(input, nextSequence);
    const nextState: DocumentNumberAllocationState = {
        ...current,
        revision: current.revision + 1,
        days: {
            ...current.days,
            [input.businessDate]: { lastSequence: nextSequence }
        },
        allocations: {
            ...current.allocations,
            [input.request.commandId]: allocation
        }
    };
    return allocated(nextState, allocation);
}

export function parseDocumentNumberAllocationState(
    value: unknown
): DocumentNumberAllocationState | null {
    if (!isObject(value)) {
        return null;
    }
    const state = value as Partial<DocumentNumberAllocationState>;
    if (
        state.schemaVersion !== 1
        || !isKey(state.accountId)
        || !isDocumentType(state.documentType)
        || !isPositiveInteger(state.revision)
        || !isObject(state.days)
        || !isObject(state.allocations)
    ) {
        return null;
    }

    const days: Record<string, DocumentNumberDayState> = {};
    for (const [businessDate, rawDay] of Object.entries(state.days)) {
        if (
            !isBusinessDate(businessDate)
            || !isObject(rawDay)
            || !isPositiveInteger(rawDay.lastSequence)
        ) {
            return null;
        }
        days[businessDate] = { lastSequence: rawDay.lastSequence };
    }
    if (Object.keys(days).length === 0) {
        return null;
    }

    const allocations: Record<string, CanonicalDocumentNumberAllocation> = {};
    const numbers = new Set<string>();
    const sequencesByDay = new Map<string, Set<number>>();
    const maxByDay = new Map<string, number>();
    for (const [commandId, rawAllocation] of Object.entries(state.allocations)) {
        const allocation = parseAllocation(rawAllocation, commandId);
        if (
            !allocation
            || allocation.accountId !== state.accountId
            || allocation.documentType !== state.documentType
            || !days[allocation.businessDate]
            || numbers.has(allocation.documentNumber)
        ) {
            return null;
        }
        const daySequences = sequencesByDay.get(allocation.businessDate)
            ?? new Set<number>();
        if (daySequences.has(allocation.sequence)) {
            return null;
        }
        daySequences.add(allocation.sequence);
        sequencesByDay.set(allocation.businessDate, daySequences);
        maxByDay.set(
            allocation.businessDate,
            Math.max(maxByDay.get(allocation.businessDate) ?? 0, allocation.sequence)
        );
        numbers.add(allocation.documentNumber);
        allocations[commandId] = allocation;
    }
    if (Object.keys(allocations).length === 0) {
        return null;
    }
    if (state.revision !== Object.keys(allocations).length) {
        return null;
    }
    for (const [businessDate, day] of Object.entries(days)) {
        if ((maxByDay.get(businessDate) ?? 0) !== day.lastSequence) {
            return null;
        }
    }

    return {
        schemaVersion: 1,
        accountId: state.accountId,
        documentType: state.documentType,
        revision: state.revision,
        days,
        allocations
    };
}

export function calculateDocumentNumberAllocationChecksum(
    allocation:
        | Omit<CanonicalDocumentNumberAllocation, "allocationChecksum">
        | CanonicalDocumentNumberAllocation
): string {
    return canonicalChecksum(normalizeJsonObject({
        schemaVersion: allocation.schemaVersion,
        allocationId: allocation.allocationId,
        accountId: allocation.accountId,
        documentType: allocation.documentType,
        commandType: allocation.commandType,
        commandId: allocation.commandId,
        targetId: allocation.targetId,
        requestChecksum: allocation.requestChecksum,
        businessDate: allocation.businessDate,
        timezone: allocation.timezone,
        sequence: allocation.sequence,
        documentNumber: allocation.documentNumber,
        allocatedAt: allocation.allocatedAt
    }));
}

function buildAllocation(
    input: DocumentNumberAllocationTransactionInput,
    sequence: number
): CanonicalDocumentNumberAllocation {
    const base = {
        schemaVersion: 1 as const,
        allocationId: input.request.commandId,
        accountId: input.request.accountId,
        documentType: input.request.documentType,
        commandType: input.request.commandType,
        commandId: input.request.commandId,
        targetId: input.request.targetId,
        requestChecksum: input.request.requestChecksum,
        businessDate: input.businessDate,
        timezone: input.timezone,
        sequence,
        documentNumber: formatCanonicalDocumentNumber(
            input.request.documentType,
            input.businessDate,
            sequence
        ),
        allocatedAt: input.now
    };
    return {
        ...base,
        allocationChecksum: calculateDocumentNumberAllocationChecksum(base)
    };
}

function parseAllocation(
    value: unknown,
    commandId: string
): CanonicalDocumentNumberAllocation | null {
    if (!isObject(value)) {
        return null;
    }
    const allocation = value as Partial<CanonicalDocumentNumberAllocation>;
    if (
        allocation.schemaVersion !== 1
        || allocation.allocationId !== commandId
        || allocation.commandId !== commandId
        || !isKey(commandId)
        || !isKey(allocation.accountId)
        || !isDocumentType(allocation.documentType)
        || !isCommandType(allocation.commandType)
        || commandTypeFor(allocation.documentType) !== allocation.commandType
        || !isKey(allocation.targetId)
        || expectedCommandId(allocation.documentType, allocation.targetId) !== commandId
        || !isChecksum(allocation.requestChecksum)
        || !isBusinessDate(allocation.businessDate)
        || !isTimezone(allocation.timezone)
        || !isPositiveInteger(allocation.sequence)
        || allocation.documentNumber !== formatCanonicalDocumentNumber(
            allocation.documentType,
            allocation.businessDate!,
            allocation.sequence
        )
        || !isNonNegativeFinite(allocation.allocatedAt)
        || deriveBusinessDate(allocation.allocatedAt, allocation.timezone)
            !== allocation.businessDate
        || !isChecksum(allocation.allocationChecksum)
    ) {
        return null;
    }
    const normalized = allocation as CanonicalDocumentNumberAllocation;
    return normalized.allocationChecksum
        === calculateDocumentNumberAllocationChecksum(normalized)
        ? normalized
        : null;
}

export function validateRequest(
    request: AllocateDocumentNumberRequest
): Extract<DocumentNumberAllocationResult, { kind: "rejected" }>["code"] | null {
    if (request.schemaVersion !== 1) {
        return "INVALID_DOCUMENT_NUMBER_REQUEST";
    }
    if (!isDocumentType(request.documentType)) {
        return "UNSUPPORTED_DOCUMENT_TYPE";
    }
    if (!isCommandType(request.commandType)) {
        return "COMMAND_TYPE_MISMATCH";
    }
    if (commandTypeFor(request.documentType) !== request.commandType) {
        return "COMMAND_TYPE_MISMATCH";
    }
    if (
        !isKey(request.accountId)
        || !isKey(request.commandId)
        || !isKey(request.targetId)
        || expectedCommandId(request.documentType, request.targetId)
            !== request.commandId
        || !isChecksum(request.requestChecksum)
    ) {
        return "INVALID_DOCUMENT_NUMBER_REQUEST";
    }
    return null;
}

export function commandTypeFor(
    documentType: CanonicalDocumentType
): CanonicalDocumentCommandType {
    return documentType === "invoice"
        ? "invoice.issue"
        : "invoiceReturn.execute";
}

export function expectedCommandId(
    documentType: CanonicalDocumentType,
    targetId: string
): string {
    return documentType === "invoice"
        ? `invoice-issue-${targetId}`
        : `invoice-return-execute-${targetId}`;
}

function sameRequestIdentity(
    allocation: CanonicalDocumentNumberAllocation,
    request: AllocateDocumentNumberRequest
): boolean {
    return allocation.accountId === request.accountId
        && allocation.documentType === request.documentType
        && allocation.commandType === request.commandType
        && allocation.commandId === request.commandId
        && allocation.targetId === request.targetId
        && allocation.requestChecksum === request.requestChecksum;
}

function allocated(
    state: DocumentNumberAllocationState,
    allocation: CanonicalDocumentNumberAllocation
): DocumentNumberAllocationEvaluation {
    return {
        nextState: state,
        result: {
            kind: "allocated",
            allocationRevision: state.revision,
            allocation
        }
    };
}

function rejected(
    code: Extract<DocumentNumberAllocationResult, { kind: "rejected" }>["code"]
): DocumentNumberAllocationEvaluation {
    return { nextState: null, result: { kind: "rejected", code } };
}

function conflict(
    code: Extract<DocumentNumberAllocationResult, { kind: "conflict" }>["code"]
): DocumentNumberAllocationEvaluation {
    return { nextState: null, result: { kind: "conflict", code } };
}

function isDocumentType(value: unknown): value is CanonicalDocumentType {
    return value === "invoice" || value === "invoiceReturn";
}

function isCommandType(value: unknown): value is CanonicalDocumentCommandType {
    return value === "invoice.issue" || value === "invoiceReturn.execute";
}

function isTimezone(value: unknown): value is string {
    if (typeof value !== "string" || value.trim().length === 0) {
        return false;
    }
    try {
        new Intl.DateTimeFormat("en-US", { timeZone: value }).format();
        return true;
    } catch {
        return false;
    }
}

function isBusinessDate(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{8}$/.test(value)) {
        return false;
    }
    const year = Number(value.slice(0, 4));
    const month = Number(value.slice(4, 6));
    const day = Number(value.slice(6, 8));
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

function isObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isKey(value: unknown): value is string {
    return typeof value === "string"
        && value.trim().length > 0
        && !/[.#$\[\]\/]/.test(value);
}

function isChecksum(value: unknown): value is string {
    return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

function isPositiveInteger(value: unknown): value is number {
    return typeof value === "number"
        && Number.isSafeInteger(value)
        && value > 0;
}

function isNonNegativeFinite(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
