import type { Database, Reference } from "firebase-admin/database";
import type { DocumentNumberAllocationRepository } from "./DocumentNumberAllocationRepository.js";
import {
    evaluateDocumentNumberAllocationTransaction,
    parseDocumentNumberAllocationState
} from "./DocumentNumberAllocationTransaction.js";
import type {
    CanonicalDocumentType,
    DocumentNumberAllocationResult,
    DocumentNumberAllocationState,
    DocumentNumberAllocationTransactionInput
} from "./DocumentNumberTypes.js";

export class FirebaseDocumentNumberAllocationRepository
implements DocumentNumberAllocationRepository {
    constructor(private readonly database: Database) {}

    async allocate(
        input: DocumentNumberAllocationTransactionInput
    ): Promise<DocumentNumberAllocationResult> {
        let last = evaluateDocumentNumberAllocationTransaction(null, input);
        const transaction = await this.reference(
            input.request.accountId,
            input.request.documentType
        ).transaction(currentValue => {
            last = evaluateDocumentNumberAllocationTransaction(currentValue, input);
            return last.nextState ?? undefined;
        }, undefined, false);

        if (transaction.committed) {
            return last.result;
        }
        const final = evaluateDocumentNumberAllocationTransaction(
            transaction.snapshot.val(),
            input
        );
        if (final.nextState !== null) {
            throw new Error("Document number transaction stopped before persistence.");
        }
        return final.result;
    }

    async findState(
        accountId: string,
        documentType: CanonicalDocumentType
    ): Promise<DocumentNumberAllocationState | null> {
        const snapshot = await this.reference(accountId, documentType).get();
        if (!snapshot.exists()) {
            return null;
        }
        const state = parseDocumentNumberAllocationState(snapshot.val());
        if (
            !state
            || state.accountId !== accountId
            || state.documentType !== documentType
        ) {
            throw new Error("Document number state is malformed or path-inconsistent.");
        }
        return state;
    }

    private reference(
        accountId: string,
        documentType: CanonicalDocumentType
    ): Reference {
        return this.database.ref(
            `accounts/${accountId}/documentNumberAllocations/${documentType}`
        );
    }
}
