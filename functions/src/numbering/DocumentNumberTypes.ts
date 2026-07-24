export const DOCUMENT_NUMBER_SCHEMA_VERSION = 1 as const;

export type CanonicalDocumentType = "invoice" | "invoiceReturn";
export type CanonicalDocumentCommandType =
    | "invoice.issue"
    | "invoiceReturn.execute";

export type AllocateDocumentNumberRequest = {
    schemaVersion: typeof DOCUMENT_NUMBER_SCHEMA_VERSION;
    accountId: string;
    documentType: CanonicalDocumentType;
    commandType: CanonicalDocumentCommandType;
    commandId: string;
    targetId: string;
    requestChecksum: string;
};

export type CanonicalDocumentNumberAllocation = {
    schemaVersion: typeof DOCUMENT_NUMBER_SCHEMA_VERSION;
    allocationId: string;
    accountId: string;
    documentType: CanonicalDocumentType;
    commandType: CanonicalDocumentCommandType;
    commandId: string;
    targetId: string;
    requestChecksum: string;
    businessDate: string;
    timezone: string;
    sequence: number;
    documentNumber: string;
    allocatedAt: number;
    allocationChecksum: string;
};

export type DocumentNumberDayState = {
    lastSequence: number;
};

export type DocumentNumberAllocationState = {
    schemaVersion: typeof DOCUMENT_NUMBER_SCHEMA_VERSION;
    accountId: string;
    documentType: CanonicalDocumentType;
    revision: number;
    days: Record<string, DocumentNumberDayState>;
    allocations: Record<string, CanonicalDocumentNumberAllocation>;
};

export type DocumentNumberAllocationResult =
    | {
        kind: "allocated" | "exactMatch";
        allocationRevision: number;
        allocation: CanonicalDocumentNumberAllocation;
    }
    | {
        kind: "rejected";
        code:
            | "INVALID_DOCUMENT_NUMBER_REQUEST"
            | "UNSUPPORTED_DOCUMENT_TYPE"
            | "COMMAND_TYPE_MISMATCH"
            | "ACCOUNT_BUSINESS_TIMEZONE_REQUIRED"
            | "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
            | "ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED"
            | "ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT";
    }
    | {
        kind: "conflict";
        code:
            | "DOCUMENT_NUMBER_ALLOCATION_CONFLICT"
            | "DOCUMENT_NUMBER_STATE_CONFLICT";
    };

export type DocumentNumberAllocationTransactionInput = {
    request: AllocateDocumentNumberRequest;
    businessDate: string;
    timezone: string;
    now: number;
};
