import { readFileSync } from "node:fs";
import {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment,
    type RulesTestEnvironment
} from "@firebase/rules-unit-testing";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import { getDatabase, type Database } from "firebase-admin/database";
import { get, ref, set } from "firebase/database";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type {
    AccountBusinessTimezoneProvider
} from "../../src/numbering/AccountBusinessTimezoneProvider.js";
import {
    CanonicalDocumentNumberAllocationService,
    allocationToCanonicalDocumentNumberProof
} from "../../src/numbering/CanonicalDocumentNumberAllocationService.js";
import {
    FirebaseDocumentNumberAllocationRepository
} from "../../src/numbering/FirebaseDocumentNumberAllocationRepository.js";
import type {
    AllocateDocumentNumberRequest,
    CanonicalDocumentNumberAllocation
} from "../../src/numbering/DocumentNumberTypes.js";
import {
    calculateCanonicalDocumentNumberAllocationChecksum,
    validateExecuteReturnPublicationRequest
} from "../../src/publication/CommercialPublicationPlanBuilder.js";
import type {
    CanonicalDocumentNumberProof,
    ExecuteReturnPublicationRequest
} from "../../src/publication/CommercialPublicationTypes.js";
import {
    canonicalChecksum,
    normalizeJsonObject
} from "../../src/trusted/CanonicalJson.js";

const PROJECT_ID = "abonibal-erp-test";
const ACCOUNT_ID = "numbering-account-a";
const OTHER_ACCOUNT_ID = "numbering-account-b";
const MEMBER_UID = "numbering-member-a";
const CHECKSUM_A = "a".repeat(64);
const CHECKSUM_B = "b".repeat(64);

let environment: RulesTestEnvironment;
let adminApp: App;
let adminDatabase: Database;

class FixedTimezoneProvider implements AccountBusinessTimezoneProvider {
    constructor(private readonly timezone = "Asia/Damascus") {}

    async getAccountBusinessTimezone(): Promise<string> {
        return this.timezone;
    }
}

beforeAll(async () => {
    const rules = readFileSync("../database.test.rules.json", "utf8");
    environment = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        database: { host: "127.0.0.1", port: 9001, rules }
    });
    adminApp = initializeApp({
        projectId: PROJECT_ID,
        databaseURL: `http://127.0.0.1:9001?ns=${PROJECT_ID}`
    }, "document-number-allocation-emulator-test");
    adminDatabase = getDatabase(adminApp);
});

beforeEach(async () => {
    await environment.clearDatabase();
    await environment.withSecurityRulesDisabled(async context => {
        await set(
            ref(context.database(), `accountMembers/${ACCOUNT_ID}/${MEMBER_UID}`),
            true
        );
    });
});

afterAll(async () => {
    await environment.cleanup();
    await deleteApp(adminApp);
});

describe("canonical document number allocation transaction", () => {
    it("allocates two concurrent Invoice commands with unique contiguous numbers", async () => {
        const service = allocationService();
        const outcomes = await Promise.all([
            service.allocate(invoiceRequest("pair-a")),
            service.allocate(invoiceRequest("pair-b"))
        ]);
        expect(outcomes.map(outcome => allocation(outcome).sequence)
            .sort((a, b) => a - b)).toEqual([1, 2]);
        expect(new Set(outcomes.map(outcome =>
            allocation(outcome).documentNumber
        )).size).toBe(2);
    });

    it("allocates twenty concurrent unique Invoice numbers in one day counter", async () => {
        const service = allocationService();
        const outcomes = await Promise.all(Array.from({ length: 20 }, (_, index) =>
            service.allocate(invoiceRequest(`parallel-${index + 1}`))
        ));
        const allocations = outcomes.map(allocation);
        expect(new Set(allocations.map(item => item.documentNumber)).size).toBe(20);
        expect(allocations.map(item => item.sequence).sort((a, b) => a - b))
            .toEqual(Array.from({ length: 20 }, (_, index) => index + 1));

        const state = await repository().findState(ACCOUNT_ID, "invoice");
        expect(state?.revision).toBe(20);
        expect(state?.days["20260724"]?.lastSequence).toBe(20);
        expect(Object.keys(state?.allocations ?? {})).toHaveLength(20);
    });

    it("deduplicates concurrent exact requests with one allocation", async () => {
        const service = allocationService();
        const request = invoiceRequest("exact");
        const outcomes = await Promise.all([
            service.allocate(request),
            service.allocate(request)
        ]);
        expect(outcomes.map(outcome => outcome.kind).sort()).toEqual([
            "allocated",
            "exactMatch"
        ]);
        const state = await repository().findState(ACCOUNT_ID, "invoice");
        expect(state?.revision).toBe(1);
        expect(state?.days["20260724"]?.lastSequence).toBe(1);
        expect(Object.keys(state?.allocations ?? {})).toHaveLength(1);
    });

    it("serializes conflicting concurrent reuse of one command identity", async () => {
        const service = allocationService();
        const original = invoiceRequest("conflict");
        const changed = { ...original, requestChecksum: CHECKSUM_B };
        const outcomes = await Promise.all([
            service.allocate(original),
            service.allocate(changed)
        ]);

        expect(outcomes.filter(outcome => outcome.kind === "allocated"))
            .toHaveLength(1);
        expect(outcomes.filter(outcome => outcome.kind === "conflict"))
            .toHaveLength(1);
        const state = await repository().findState(ACCOUNT_ID, "invoice");
        expect(state?.revision).toBe(1);
        expect(Object.keys(state?.allocations ?? {})).toHaveLength(1);
    });

    it("isolates Invoice, InvoiceReturn, and account counters", async () => {
        const service = allocationService();
        const otherAccount = {
            ...invoiceRequest("other"),
            accountId: OTHER_ACCOUNT_ID
        };
        const outcomes = await Promise.all([
            service.allocate(invoiceRequest("invoice")),
            service.allocate(returnRequest("return")),
            service.allocate(otherAccount)
        ]);

        expect(outcomes.map(outcome => allocation(outcome).documentNumber))
            .toEqual([
                "INV-20260724-0001",
                "RET-20260724-0001",
                "INV-20260724-0001"
            ]);
    });

    it("preserves an exact allocation when retried after midnight", async () => {
        let now = Date.parse("2026-07-24T12:00:00.000Z");
        const service = allocationService(() => now);
        const request = returnRequest("rollover");
        const first = allocation(await service.allocate(request));
        now = Date.parse("2026-07-25T12:00:00.000Z");
        const retry = await service.allocate(request);

        expect(retry.kind).toBe("exactMatch");
        expect(allocation(retry)).toEqual(first);
        const state = await repository().findState(ACCOUNT_ID, "invoiceReturn");
        expect(Object.keys(state?.days ?? {})).toEqual(["20260724"]);
    });

    it("produces a proof checksum accepted by the V1-SYNC-007H contract", async () => {
        const result = allocation(await allocationService()
            .allocate(returnRequest("proof")));
        const proof = allocationToCanonicalDocumentNumberProof(result);

        expect(proof.allocationChecksum).toBe(
            calculateCanonicalDocumentNumberAllocationChecksum(proof)
        );
        expect(proof.documentType).toBe("invoiceReturn");
        expect(proof.commandType).toBe("invoiceReturn.execute");
        expect(() => validateExecuteReturnPublicationRequest(
            publicationRequest(proof)
        )).not.toThrow();
    });

    it("denies direct client writes while preserving authorized account reads", async () => {
        const path =
            `accounts/${ACCOUNT_ID}/documentNumberAllocations/invoice`;
        const foreignPath =
            `accounts/${OTHER_ACCOUNT_ID}/documentNumberAllocations/invoice`;
        const own = environment.authenticatedContext(MEMBER_UID).database();
        const unauthenticated = environment.unauthenticatedContext().database();
        const payload = {
            schemaVersion: 1,
            accountId: ACCOUNT_ID,
            documentType: "invoice",
            revision: 1
        };

        await assertFails(set(ref(own, path), payload));
        await assertSucceeds(get(ref(own, path)));
        await assertFails(set(ref(own, foreignPath), payload));
        await assertFails(get(ref(own, foreignPath)));
        await assertFails(set(ref(unauthenticated, path), payload));
        await assertFails(get(ref(unauthenticated, path)));
    });
});

function repository(): FirebaseDocumentNumberAllocationRepository {
    return new FirebaseDocumentNumberAllocationRepository(adminDatabase);
}

function allocationService(
    now: () => number = () => Date.parse("2026-07-24T12:00:00.000Z")
): CanonicalDocumentNumberAllocationService {
    return new CanonicalDocumentNumberAllocationService(
        repository(),
        new FixedTimezoneProvider(),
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
    proof: CanonicalDocumentNumberProof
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
