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
import {
    createCanonicalDocumentNumberAllocationService
} from "../../src/numbering/CanonicalDocumentNumberAllocationFactory.js";
import type {
    AllocateDocumentNumberRequest
} from "../../src/numbering/DocumentNumberTypes.js";
import {
    accountBusinessTimezonePath,
    calculateAccountBusinessTimezoneRequestChecksum,
    type AccountBusinessTimezoneRecord,
    type SetAccountBusinessTimezoneInput
} from "../../src/timezone/AccountBusinessTimezoneRecord.js";
import {
    FirebaseAccountBusinessTimezoneProvider
} from "../../src/timezone/FirebaseAccountBusinessTimezoneProvider.js";
import {
    FirebaseAccountBusinessTimezoneRepository
} from "../../src/timezone/FirebaseAccountBusinessTimezoneRepository.js";

const PROJECT_ID = "abonibal-erp-test";
const ACCOUNT_ID = "timezone-account-a";
const OTHER_ACCOUNT_ID = "timezone-account-b";
const MEMBER_UID = "timezone-member-a";
const CHECKSUM = "a".repeat(64);

let environment: RulesTestEnvironment;
let adminApp: App;
let adminDatabase: Database;

beforeAll(async () => {
    const rules = readFileSync("../database.test.rules.json", "utf8");
    environment = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        database: { host: "127.0.0.1", port: 9001, rules }
    });
    adminApp = initializeApp({
        projectId: PROJECT_ID,
        databaseURL: `http://127.0.0.1:9001?ns=${PROJECT_ID}`
    }, "account-business-timezone-emulator-test");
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

describe("canonical account business timezone Firebase foundation", () => {
    it("allows Admin create/read and denies direct client writes", async () => {
        const created = await repository().setForTrustedBootstrap(
            setting("Europe/Istanbul", 0, "timezone-a", 10)
        );
        expect(created.kind).toBe("created");
        const record = successfulRecord(created);
        await expect(provider().getAccountBusinessTimezone(ACCOUNT_ID))
            .resolves.toBe("Europe/Istanbul");

        const own = environment.authenticatedContext(MEMBER_UID).database();
        const unauthenticated = environment.unauthenticatedContext().database();

        await assertSucceeds(get(ref(
            own,
            accountBusinessTimezonePath(ACCOUNT_ID)
        )));
        await assertFails(set(ref(
            own,
            accountBusinessTimezonePath(ACCOUNT_ID)
        ), record));
        await assertFails(set(ref(
            own,
            accountBusinessTimezonePath(OTHER_ACCOUNT_ID)
        ), { ...record, accountId: OTHER_ACCOUNT_ID }));
        await assertFails(get(ref(
            own,
            accountBusinessTimezonePath(OTHER_ACCOUNT_ID)
        )));
        await assertFails(set(ref(
            unauthenticated,
            accountBusinessTimezonePath(ACCOUNT_ID)
        ), record));
        await assertFails(get(ref(
            unauthenticated,
            accountBusinessTimezonePath(ACCOUNT_ID)
        )));
    });

    it("enforces Admin CAS, exact retry, and stale revision conflict", async () => {
        const repositoryInstance = repository();
        const createInput = setting(
            "Europe/Istanbul",
            0,
            "timezone-a",
            10
        );
        const first = await repositoryInstance.setForTrustedBootstrap(createInput);
        expect(first.kind).toBe("created");
        const exact = await repositoryInstance.setForTrustedBootstrap(createInput);
        expect(exact.kind).toBe("exactMatch");

        const update = await repositoryInstance.setForTrustedBootstrap(
            setting("Asia/Dubai", 1, "timezone-b", 20)
        );
        expect(update.kind).toBe("updated");
        expect(successfulRecord(update)).toMatchObject({
            revision: 2,
            timezone: "Asia/Dubai",
            createdAt: 10,
            updatedAt: 20
        });

        await expect(repositoryInstance.setForTrustedBootstrap(
            setting("UTC", 1, "timezone-c", 30)
        )).resolves.toEqual({
            kind: "conflict",
            code: "ACCOUNT_BUSINESS_TIMEZONE_REVISION_CONFLICT"
        });
    });

    it("blocks missing, invalid, and checksum-corrupt provider state", async () => {
        await expect(provider().getAccountBusinessTimezone(ACCOUNT_ID))
            .rejects.toMatchObject({
                code: "ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED"
            });

        const created = await repository().setForTrustedBootstrap(
            setting("Europe/Istanbul", 0, "timezone-a", 10)
        );
        const record = successfulRecord(created);
        await adminDatabase.ref(accountBusinessTimezonePath(ACCOUNT_ID)).set({
            ...record,
            timezone: "TRT"
        });
        await expect(provider().getAccountBusinessTimezone(ACCOUNT_ID))
            .rejects.toMatchObject({
                code: "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
            });

        await adminDatabase.ref(accountBusinessTimezonePath(ACCOUNT_ID)).set({
            ...record,
            checksum: "b".repeat(64)
        });
        await expect(provider().getAccountBusinessTimezone(ACCOUNT_ID))
            .rejects.toMatchObject({
                code: "ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT"
            });
    });

    it("integrates the provider and preserves allocation across a timezone change", async () => {
        const repositoryInstance = repository();
        await repositoryInstance.setForTrustedBootstrap(
            setting("Europe/Istanbul", 0, "timezone-a", 10)
        );
        const service = createCanonicalDocumentNumberAllocationService(
            adminDatabase,
            () => Date.parse("2026-07-24T20:30:00.000Z")
        );
        const commandA = invoiceRequest("command-a");
        const first = allocation(await service.allocate(commandA));
        expect(first).toMatchObject({
            timezone: "Europe/Istanbul",
            businessDate: "20260724"
        });

        const timezoneUpdate = await repositoryInstance.setForTrustedBootstrap(
            setting("Asia/Dubai", 1, "timezone-b", 20)
        );
        if (timezoneUpdate.kind === "conflict") {
            throw new Error(timezoneUpdate.code);
        }
        expect(timezoneUpdate).toMatchObject({ kind: "updated" });
        const retry = await service.allocate(commandA);
        expect(retry.kind).toBe("exactMatch");
        expect(allocation(retry)).toEqual(first);

        const commandB = allocation(await service.allocate(
            invoiceRequest("command-b")
        ));
        expect(commandB).toMatchObject({
            timezone: "Asia/Dubai",
            businessDate: "20260725"
        });
    });

    it("blocks number allocation when the account timezone is absent", async () => {
        const service = createCanonicalDocumentNumberAllocationService(
            adminDatabase,
            () => Date.parse("2026-07-24T20:30:00.000Z")
        );
        await expect(service.allocate(invoiceRequest("missing")))
            .resolves.toEqual({
                kind: "rejected",
                code: "ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED"
            });
    });
});

function repository(): FirebaseAccountBusinessTimezoneRepository {
    return new FirebaseAccountBusinessTimezoneRepository(adminDatabase);
}

function provider(): FirebaseAccountBusinessTimezoneProvider {
    return new FirebaseAccountBusinessTimezoneProvider(repository());
}

function setting(
    timezone: string,
    expectedRevision: number,
    sourceCommandId: string,
    now: number
): SetAccountBusinessTimezoneInput {
    return {
        accountId: ACCOUNT_ID,
        timezone,
        expectedRevision,
        sourceCommandId,
        requestChecksum: calculateAccountBusinessTimezoneRequestChecksum({
            accountId: ACCOUNT_ID,
            timezone,
            sourceCommandId
        }),
        now
    };
}

function successfulRecord(
    result: Awaited<ReturnType<
        FirebaseAccountBusinessTimezoneRepository["setForTrustedBootstrap"]
    >>
): AccountBusinessTimezoneRecord {
    if (result.kind === "conflict") {
        throw new Error(result.code);
    }
    return result.record;
}

function invoiceRequest(commandId: string): AllocateDocumentNumberRequest {
    return {
        schemaVersion: 1,
        accountId: ACCOUNT_ID,
        documentType: "invoice",
        commandType: "invoice.issue",
        commandId: `invoice-issue-${commandId}`,
        targetId: commandId,
        requestChecksum: CHECKSUM
    };
}

function allocation(
    result: Awaited<ReturnType<
        ReturnType<typeof createCanonicalDocumentNumberAllocationService>["allocate"]
    >>
) {
    if (result.kind === "rejected" || result.kind === "conflict") {
        throw new Error(result.code);
    }
    return result.allocation;
}
