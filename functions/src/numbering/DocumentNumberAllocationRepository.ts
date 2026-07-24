import type {
    DocumentNumberAllocationResult,
    DocumentNumberAllocationState,
    DocumentNumberAllocationTransactionInput
} from "./DocumentNumberTypes.js";

export interface DocumentNumberAllocationRepository {
    allocate(
        input: DocumentNumberAllocationTransactionInput
    ): Promise<DocumentNumberAllocationResult>;
    findState(
        accountId: string,
        documentType: "invoice" | "invoiceReturn"
    ): Promise<DocumentNumberAllocationState | null>;
}
