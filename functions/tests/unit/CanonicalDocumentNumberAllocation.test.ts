import { describe, expect, it } from "vitest";
import type {
    AccountBusinessTimezoneProvider
} from "../../src/numbering/AccountBusinessTimezoneProvider.js";
import {
    deriveBusinessDate
} from "../../src/numbering/AccountBusinessTimezoneProvider.js";
import {
    CanonicalDocumentNumberAllocationService,
    allocationToCanonicalDocumentNumberProof
} from "../../src/numbering/CanonicalDocumentNumberAllocationService.js";
import {
    formatCanonicalDocumentNumber
} from "../../src/numbering/CanonicalDocumentNumberFormatter.js";
import {
    calculateDocumentNumberAllocationChecksum,
    evaluateDocumentNumberAllocationTransaction
} from "../../src/numbering/DocumentNumberAllocationTransaction.js";
import type {
    AllocateDocumentNumberRequest,
    CanonicalDocumentNumberAllocation
} from "../../src/numbering/DocumentNumberTypes.js";
import {
    calculateCanonicalDocumentNumberAllocationChecksum,
    validateExecuteReturnPublicationRequest
} from "../../src/publication/CommercialPublicationPlanBuilder.js";
import type {
    ExecuteReturnPublicationRequest
} from "../../src/publication/CommercialPublicationTypes.js";
import {
    canonicalChecksum,
    normalizeJsonObject
} from "../../src/trusted/CanonicalJson.js";
import {
    InMemoryDocumentNumberAllocationRepository
} from "../helpers/InMemoryDocumentNumberAllocationRepository.js";

const ACCOUNT_ID = "numbering-account-a";
const CHECKSUM_A = "a".repeat(64);
const CHECKSUM_B = "b".repeat(64);

class FixedTimezoneProvider implements AccountBusinessTimezoneProvider {
    constructor(private readonly timezone: string | null) {}

    async getAccountBusinessTimezone(): Promise<string | null> {
        return this.timezone;
    }
}

describe("canonical commercial document number allocation", () => {
    it("allocates canonical Invoice and InvoiceReturn formats", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);

        const invoice = await service.allocate(invoiceRequest("invoice-1"));
        const returned = await service.allocate(returnRequest("return-1"));

        expect(allocation(invoice).documentNumber).toBe("INV-20260724-0001");
        expect(allocation(returned).documentNumber).toBe("RET-20260724-0001");
        expect(allocation(invoice).sequence).toBe(1);
        expect(allocation(returned).sequence).toBe(1);
    });

    it("does not wrap or truncate sequences above 9999", () => {
        expect(formatCanonicalDocumentNumber(
            "invoice",
            "20260724",
            10_000
        )).toBe("INV-20260724-10000");
    });

    it("keeps an exact retry stable across a business-date rollover", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        let now = Date.parse("2026-07-24T12:00:00.000Z");
        const service = createService(repository, "Asia/Damascus", () => now);
        const request = invoiceRequest("rollover");

        const first = allocation(await service.allocate(request));
        now = Date.parse("2026-07-25T12:00:00.000Z");
        const retry = await service.allocate(request);

        expect(retry.kind).toBe("exactMatch");
        expect(allocation(retry)).toEqual(first);
        expect(Object.keys(
            (await repository.findState(ACCOUNT_ID, "invoice"))!.days
        )).toEqual(["20260724"]);
    });

    it("rejects a changed checksum under the same command identity", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);
        await service.allocate(invoiceRequest("conflict"));

        await expect(service.allocate({
            ...invoiceRequest("conflict"),
            requestChecksum: CHECKSUM_B
        })).resolves.toEqual({
            kind: "conflict",
            code: "DOCUMENT_NUMBER_ALLOCATION_CONFLICT"
        });
    });

    it("allocates twenty concurrent requests with unique monotonic sequences", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);
        const outcomes = await Promise.all(Array.from({ length: 20 }, (_, index) =>
            service.allocate(invoiceRequest(`concurrent-${index + 1}`))
        ));
        const sequences = outcomes.map(outcome => allocation(outcome).sequence)
            .sort((a, b) => a - b);
        expect(sequences).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
        expect(new Set(outcomes.map(outcome =>
            allocation(outcome).documentNumber
        )).size).toBe(20);
    });

    it("allocates two concurrent commands with contiguous unique numbers", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);
        const outcomes = await Promise.all([
            service.allocate(invoiceRequest("parallel-a")),
            service.allocate(invoiceRequest("parallel-b"))
        ]);

        expect(outcomes.map(outcome => allocation(outcome).sequence)
            .sort((a, b) => a - b)).toEqual([1, 2]);
        expect(new Set(outcomes.map(outcome =>
            allocation(outcome).documentNumber
        )).size).toBe(2);
    });

    it("deduplicates concurrent exact requests without incrementing twice", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);
        const request = returnRequest("concurrent-exact");
        const outcomes = await Promise.all([
            service.allocate(request),
            service.allocate(request)
        ]);

        expect(outcomes.map(outcome => outcome.kind).sort()).toEqual([
            "allocated",
            "exactMatch"
        ]);
        expect((await repository.findState(
            ACCOUNT_ID,
            "invoiceReturn"
        ))!.days["20260724"]!.lastSequence).toBe(1);
    });

    it("isolates counters by account and document type", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);
        const other = {
            ...invoiceRequest("other-account"),
            accountId: "numbering-account-b"
        };

        const results = await Promise.all([
            service.allocate(invoiceRequest("invoice-a")),
            service.allocate(returnRequest("return-a")),
            service.allocate(other)
        ]);
        expect(results.map(result => allocation(result).sequence)).toEqual([1, 1, 1]);
    });

    it("rejects unsupported document and mismatched command types before storage", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);

        const unsupported = await service.allocate({
            ...invoiceRequest("unsupported"),
            documentType: "purchase"
        } as unknown as AllocateDocumentNumberRequest);
        const mismatch = await service.allocate({
            ...invoiceRequest("mismatch"),
            commandType: "invoiceReturn.execute"
        });

        expect(unsupported).toEqual({
            kind: "rejected",
            code: "UNSUPPORTED_DOCUMENT_TYPE"
        });
        expect(mismatch).toEqual({
            kind: "rejected",
            code: "COMMAND_TYPE_MISMATCH"
        });
        expect(repository.allocateCalls).toBe(0);
    });

    it("requires a configured valid account business timezone with no fallback", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const missing = createService(repository, null);
        const invalid = createService(repository, "Not/A_Timezone");

        await expect(missing.allocate(invoiceRequest("missing-timezone")))
            .resolves.toEqual({
                kind: "rejected",
                code: "ACCOUNT_BUSINESS_TIMEZONE_REQUIRED"
            });
        await expect(invalid.allocate(invoiceRequest("invalid-timezone")))
            .resolves.toEqual({
                kind: "rejected",
                code: "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
            });
        expect(repository.allocateCalls).toBe(0);
    });

    it("derives business dates from the trusted account timezone, including DST", () => {
        const instant = Date.parse("2026-01-01T21:30:00.000Z");
        expect(deriveBusinessDate(instant, "Asia/Damascus")).toBe("20260102");
        expect(deriveBusinessDate(instant, "America/New_York")).toBe("20260101");

        expect(deriveBusinessDate(
            Date.parse("2026-03-08T04:30:00.000Z"),
            "America/New_York"
        )).toBe("20260307");
        expect(deriveBusinessDate(
            Date.parse("2026-03-08T07:30:00.000Z"),
            "America/New_York"
        )).toBe("20260308");
    });

    it("uses the injected trusted clock rather than caller locale or time", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(
            repository,
            "Asia/Damascus",
            () => Date.parse("2031-12-31T22:00:00.000Z")
        );
        const result = allocation(await service.allocate(invoiceRequest("clock")));

        expect(result.businessDate).toBe("20320101");
        expect("timestamp" in invoiceRequest("clock")).toBe(false);
    });

    it("rejects malformed persisted state without allocating over it", () => {
        const evaluation = evaluateDocumentNumberAllocationTransaction({
            schemaVersion: 1,
            accountId: ACCOUNT_ID,
            documentType: "invoice",
            revision: 1,
            days: { "20260724": { lastSequence: 4 } },
            allocations: {}
        }, {
            request: invoiceRequest("corrupt"),
            businessDate: "20260724",
            timezone: "Asia/Damascus",
            now: Date.parse("2026-07-24T12:00:00.000Z")
        });

        expect(evaluation).toEqual({
            nextState: null,
            result: {
                kind: "conflict",
                code: "DOCUMENT_NUMBER_STATE_CONFLICT"
            }
        });
    });

    it("rejects a corrupt stored allocation checksum without auto-repair", () => {
        const input = {
            request: invoiceRequest("first"),
            businessDate: "20260724",
            timezone: "Asia/Damascus",
            now: Date.parse("2026-07-24T12:00:00.000Z")
        };
        const first = evaluateDocumentNumberAllocationTransaction(null, input);
        const corrupt = structuredClone(first.nextState!);
        corrupt.allocations[input.request.commandId]!.allocationChecksum =
            "f".repeat(64);
        const next = evaluateDocumentNumberAllocationTransaction(corrupt, {
            ...input,
            request: invoiceRequest("second")
        });

        expect(next).toEqual({
            nextState: null,
            result: {
                kind: "conflict",
                code: "DOCUMENT_NUMBER_STATE_CONFLICT"
            }
        });
    });

    it("creates a checksum-bound proof accepted by V1-SYNC-007H", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const service = createService(repository);
        const result = allocation(await service.allocate(returnRequest("proof")));
        const proof = allocationToCanonicalDocumentNumberProof(result);
        const request = publicationRequest(proof);

        expect(proof.allocationChecksum).toBe(
            calculateDocumentNumberAllocationChecksum(result)
        );
        expect(proof.allocationChecksum).toBe(
            calculateCanonicalDocumentNumberAllocationChecksum(proof)
        );
        expect(() => validateExecuteReturnPublicationRequest(request)).not.toThrow();
    });

    it("rejects a tampered document-number proof at the publication boundary", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const result = allocation(await createService(repository)
            .allocate(returnRequest("proof-tamper")));
        const proof = allocationToCanonicalDocumentNumberProof(result);

        expect(() => validateExecuteReturnPublicationRequest(publicationRequest({
            ...proof,
            documentNumber: "RET-20260724-9999"
        }))).toThrow("DOCUMENT_NUMBER_PROOF_REQUIRED");
    });

    it("rejects tampered sequence, date, timezone, checksum, account, and type proofs", async () => {
        const repository = new InMemoryDocumentNumberAllocationRepository();
        const result = allocation(await createService(repository)
            .allocate(returnRequest("proof-fields")));
        const proof = allocationToCanonicalDocumentNumberProof(result);
        const variants = [
            { ...proof, sequence: 2 },
            { ...proof, businessDate: "20260725" },
            { ...proof, timezone: "UTC" },
            { ...proof, allocationChecksum: "f".repeat(64) },
            { ...proof, accountId: "other-account" },
            { ...proof, documentType: "invoice" as const }
        ];

        for (const variant of variants) {
            expect(() => validateExecuteReturnPublicationRequest(
                publicationRequest(variant)
            )).toThrow("DOCUMENT_NUMBER_PROOF_REQUIRED");
        }
    });
});

function createService(
    repository: InMemoryDocumentNumberAllocationRepository,
    timezone: string | null = "Asia/Damascus",
    now: () => number = () => Date.parse("2026-07-24T12:00:00.000Z")
): CanonicalDocumentNumberAllocationService {
    return new CanonicalDocumentNumberAllocationService(
        repository,
        new FixedTimezoneProvider(timezone),
        now
    );
}

function invoiceRequest(id: string): AllocateDocumentNumberRequest {
    return {
        schemaVersion: 1,
        accountId: ACCOUNT_ID,
        documentType: "invoice",
        commandType: "invoice.issue",
        commandId: `invoice-issue-${id}`,
        targetId: id,
        requestChecksum: CHECKSUM_A
    };
}

function returnRequest(id: string): AllocateDocumentNumberRequest {
    return {
        schemaVersion: 1,
        accountId: ACCOUNT_ID,
        documentType: "invoiceReturn",
        commandType: "invoiceReturn.execute",
        commandId: `invoice-return-execute-${id}`,
        targetId: id,
        requestChecksum: CHECKSUM_A
    };
}

function allocation(result: Awaited<ReturnType<
    CanonicalDocumentNumberAllocationService["allocate"]
>>): CanonicalDocumentNumberAllocation {
    if (result.kind !== "allocated" && result.kind !== "exactMatch") {
        throw new Error(`Expected allocation, received ${result.kind}.`);
    }
    return result.allocation;
}

function publicationRequest(
    proof: ReturnType<typeof allocationToCanonicalDocumentNumberProof>
): ExecuteReturnPublicationRequest {
    const data = normalizeJsonObject({
        id: proof.targetId,
        accountId: proof.accountId,
        invoiceId: "invoice-proof",
        returnNumber: "RET-DRAFT",
        invoiceNumberSnapshot: "INV-SNAPSHOT",
        status: "recorded",
        revision: 0,
        reason: "QA",
        lines: [{
            id: "return-line-1",
            invoiceLineId: "invoice-line-1",
            productId: "product-1",
            productNameSnapshot: "Product",
            quantity: 1,
            unitPriceSnapshot: 1,
            lineTotalSnapshot: 1,
            returnQuantity: 1
        }],
        total: 1,
        createdAt: "2026-07-24T00:00:00.000Z",
        createdBy: "actor",
        updatedAt: "2026-07-24T00:00:00.000Z",
        updatedBy: "actor"
    });
    return {
        schemaVersion: 1,
        accountId: proof.accountId,
        commandId: proof.allocationId,
        commandType: "invoiceReturn.execute",
        returnId: proof.targetId,
        invoiceId: "invoice-proof",
        requestChecksum: proof.requestChecksum,
        reservationChecksum: CHECKSUM_B,
        recordedReturnEnvelope: {
            data,
            meta: normalizeJsonObject({
                lifecycleStatus: "recorded",
                revision: 0,
                recordChecksum: canonicalChecksum(data)
            })
        },
        processingReceipt: {
            schemaVersion: 1,
            accountId: proof.accountId,
            commandId: proof.allocationId,
            commandType: "invoiceReturn.execute",
            targetId: proof.targetId,
            requestChecksum: proof.requestChecksum,
            status: "processing",
            attemptCount: 1,
            createdAt: 1,
            updatedAt: 1,
            processingLeaseId: "lease-proof",
            processingLeaseExpiresAt: 2
        },
        documentNumberProof: proof,
        actorId: "actor"
    };
}
