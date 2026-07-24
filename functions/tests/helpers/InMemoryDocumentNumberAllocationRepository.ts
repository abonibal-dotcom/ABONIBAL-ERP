import type { DocumentNumberAllocationRepository } from "../../src/numbering/DocumentNumberAllocationRepository.js";
import {
    evaluateDocumentNumberAllocationTransaction
} from "../../src/numbering/DocumentNumberAllocationTransaction.js";
import type {
    CanonicalDocumentType,
    DocumentNumberAllocationResult,
    DocumentNumberAllocationState,
    DocumentNumberAllocationTransactionInput
} from "../../src/numbering/DocumentNumberTypes.js";

export class InMemoryDocumentNumberAllocationRepository
implements DocumentNumberAllocationRepository {
    private readonly states = new Map<string, DocumentNumberAllocationState>();
    private queue: Promise<void> = Promise.resolve();

    allocateCalls = 0;

    async allocate(
        input: DocumentNumberAllocationTransactionInput
    ): Promise<DocumentNumberAllocationResult> {
        let result: DocumentNumberAllocationResult | undefined;
        const task = this.queue.then(() => {
            this.allocateCalls += 1;
            const key = this.key(
                input.request.accountId,
                input.request.documentType
            );
            const evaluation = evaluateDocumentNumberAllocationTransaction(
                this.states.get(key) ?? null,
                input
            );
            if (evaluation.nextState) {
                this.states.set(key, structuredClone(evaluation.nextState));
            }
            result = evaluation.result;
        });
        this.queue = task.catch(() => undefined);
        await task;
        if (!result) {
            throw new Error("In-memory allocation did not produce a result.");
        }
        return structuredClone(result);
    }

    async findState(
        accountId: string,
        documentType: CanonicalDocumentType
    ): Promise<DocumentNumberAllocationState | null> {
        await this.queue;
        const state = this.states.get(this.key(accountId, documentType));
        return state ? structuredClone(state) : null;
    }

    seed(state: DocumentNumberAllocationState): void {
        this.states.set(
            this.key(state.accountId, state.documentType),
            structuredClone(state)
        );
    }

    private key(accountId: string, documentType: CanonicalDocumentType): string {
        return `${accountId}:${documentType}`;
    }
}
