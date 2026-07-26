import { describe, expect, it } from "vitest";
import {
    AccountBusinessTimezoneConfigurationError,
    requireValidIanaTimezone
} from "../../src/numbering/AccountBusinessTimezoneProvider.js";
import {
    CanonicalDocumentNumberAllocationService
} from "../../src/numbering/CanonicalDocumentNumberAllocationService.js";
import type {
    AllocateDocumentNumberRequest
} from "../../src/numbering/DocumentNumberTypes.js";
import {
    calculateAccountBusinessTimezoneRecordChecksum,
    calculateAccountBusinessTimezoneRequestChecksum,
    evaluateAccountBusinessTimezoneTransaction,
    parseAccountBusinessTimezoneRecord,
    type AccountBusinessTimezoneRecord,
    type SetAccountBusinessTimezoneInput
} from "../../src/timezone/AccountBusinessTimezoneRecord.js";
import type {
    AccountBusinessTimezoneReader
} from "../../src/timezone/AccountBusinessTimezoneRepository.js";
import {
    FirebaseAccountBusinessTimezoneProvider
} from "../../src/timezone/FirebaseAccountBusinessTimezoneProvider.js";
import {
    InMemoryDocumentNumberAllocationRepository
} from "../helpers/InMemoryDocumentNumberAllocationRepository.js";

const ACCOUNT_ID = "timezone-account-a";
const OTHER_ACCOUNT_ID = "timezone-account-b";
const REQUEST_CHECKSUM = "a".repeat(64);

class MutableTimezoneReader implements AccountBusinessTimezoneReader {
    record: AccountBusinessTimezoneRecord | null = null;
    accountIds: string[] = [];

    async find(accountId: string): Promise<AccountBusinessTimezoneRecord | null> {
        this.accountIds.push(accountId);
        return this.record?.accountId === accountId ? this.record : null;
    }
}

describe("canonical account business timezone record", () => {
    it("validates canonical IANA values and rejects abbreviations or rewrites", () => {
        expect(requireValidIanaTimezone("Europe/Istanbul")).toBe("Europe/Istanbul");
        expect(requireValidIanaTimezone("Asia/Dubai")).toBe("Asia/Dubai");
        expect(requireValidIanaTimezone("UTC")).toBe("UTC");

        for (const invalid of [
            "TRT",
            "EET",
            "GMT+3",
            "Not/A_Timezone",
            " Asia/Dubai "
        ]) {
            expect(() => recordFor(ACCOUNT_ID, invalid))
                .toThrowError(expect.objectContaining({
                    code: "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
                }));
        }
    });

    it("creates, parses, and checksums a revision-one record", () => {
        const record = recordFor(ACCOUNT_ID, "Europe/Istanbul");
        expect(parseAccountBusinessTimezoneRecord(record, ACCOUNT_ID))
            .toEqual(record);
        expect(record.revision).toBe(1);
        expect(record.checksum).toMatch(/^[a-f0-9]{64}$/);
    });

    it("uses field-order-independent canonical checksums", () => {
        const record = recordFor(ACCOUNT_ID, "Europe/Istanbul");
        const reordered = {
            updatedAt: record.updatedAt,
            timezone: record.timezone,
            sourceCommandId: record.sourceCommandId,
            schemaVersion: record.schemaVersion,
            revision: record.revision,
            requestChecksum: record.requestChecksum,
            createdAt: record.createdAt,
            accountId: record.accountId
        };
        expect(calculateAccountBusinessTimezoneRecordChecksum(reordered))
            .toBe(record.checksum);
    });

    it("rejects account, schema, revision, and checksum corruption", () => {
        const record = recordFor(ACCOUNT_ID, "Europe/Istanbul");
        const corruptions = [
            { ...record, accountId: OTHER_ACCOUNT_ID },
            { ...record, schemaVersion: 2 },
            { ...record, revision: 0 },
            { ...record, checksum: "b".repeat(64) }
        ];

        expectStateConflict(() =>
            parseAccountBusinessTimezoneRecord(corruptions[0], ACCOUNT_ID)
        );
        for (const corruption of corruptions.slice(1)) {
            expectStateConflict(() =>
                parseAccountBusinessTimezoneRecord(corruption, corruption.accountId)
            );
        }
    });

    it("enforces revision CAS, exact retry, and command conflict", () => {
        const create = setInput(ACCOUNT_ID, "Europe/Istanbul", 0, "timezone-a", 10);
        const first = evaluateAccountBusinessTimezoneTransaction(null, create);
        expect(first.result.kind).toBe("created");
        const record = successfulRecord(first.result);

        const exact = evaluateAccountBusinessTimezoneTransaction(record, create);
        expect(exact.result.kind).toBe("exactMatch");
        expect(exact.nextRecord).toBeNull();

        const conflictingCommand = setInput(
            ACCOUNT_ID,
            "Asia/Dubai",
            1,
            "timezone-a",
            20
        );
        expect(evaluateAccountBusinessTimezoneTransaction(
            record,
            conflictingCommand
        ).result).toEqual({
            kind: "conflict",
            code: "ACCOUNT_BUSINESS_TIMEZONE_COMMAND_CONFLICT"
        });

        const update = setInput(
            ACCOUNT_ID,
            "Asia/Dubai",
            1,
            "timezone-b",
            20
        );
        const updated = evaluateAccountBusinessTimezoneTransaction(record, update);
        expect(updated.result.kind).toBe("updated");
        expect(successfulRecord(updated.result)).toMatchObject({
            revision: 2,
            timezone: "Asia/Dubai",
            createdAt: 10,
            updatedAt: 20
        });

        expect(evaluateAccountBusinessTimezoneTransaction(
            successfulRecord(updated.result),
            setInput(ACCOUNT_ID, "UTC", 1, "timezone-c", 30)
        ).result).toEqual({
            kind: "conflict",
            code: "ACCOUNT_BUSINESS_TIMEZONE_REVISION_CONFLICT"
        });
    });

    it("distinguishes missing, invalid, and corrupt provider state", async () => {
        const reader = new MutableTimezoneReader();
        const provider = new FirebaseAccountBusinessTimezoneProvider(reader);

        await expect(provider.getAccountBusinessTimezone(ACCOUNT_ID))
            .rejects.toMatchObject({
                code: "ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED"
            });

        reader.record = {
            ...recordFor(ACCOUNT_ID, "Europe/Istanbul"),
            timezone: "TRT"
        };
        expectStateConflict(() =>
            parseAccountBusinessTimezoneRecord(reader.record, ACCOUNT_ID)
        , "ACCOUNT_BUSINESS_TIMEZONE_INVALID");

        reader.record = {
            ...recordFor(ACCOUNT_ID, "Europe/Istanbul"),
            checksum: "b".repeat(64)
        };
        expectStateConflict(() =>
            parseAccountBusinessTimezoneRecord(reader.record, ACCOUNT_ID)
        );
    });

    it("reads only the supplied logical account id without a UID fallback", async () => {
        const reader = new MutableTimezoneReader();
        reader.record = recordFor(ACCOUNT_ID, "Europe/Istanbul");
        const provider = new FirebaseAccountBusinessTimezoneProvider(reader);

        await expect(provider.getAccountBusinessTimezone(ACCOUNT_ID))
            .resolves.toBe("Europe/Istanbul");
        expect(reader.accountIds).toEqual([ACCOUNT_ID]);
        expect(reader.accountIds).not.toContain("firebase-auth-uid");
    });

    it("keeps an existing allocation stable after a timezone change", async () => {
        const reader = new MutableTimezoneReader();
        reader.record = recordFor(ACCOUNT_ID, "Europe/Istanbul");
        const allocations = new InMemoryDocumentNumberAllocationRepository();
        const now = () => Date.parse("2026-07-24T20:30:00.000Z");
        const service = new CanonicalDocumentNumberAllocationService(
            allocations,
            new FirebaseAccountBusinessTimezoneProvider(reader),
            now
        );
        const commandA = invoiceRequest("command-a");

        const first = await service.allocate(commandA);
        const original = allocation(first);
        expect(original.businessDate).toBe("20260724");
        expect(original.timezone).toBe("Europe/Istanbul");

        reader.record = updatedRecord(
            reader.record,
            "Asia/Dubai",
            "timezone-b",
            20
        );
        const retry = await service.allocate({
            ...commandA,
            timezone: "browser-supplied-value"
        } as AllocateDocumentNumberRequest);
        expect(retry.kind).toBe("exactMatch");
        expect(allocation(retry)).toEqual(original);

        const second = allocation(await service.allocate(invoiceRequest("command-b")));
        expect(second.businessDate).toBe("20260725");
        expect(second.timezone).toBe("Asia/Dubai");
    });
});

function recordFor(
    accountId: string,
    timezone: string
): AccountBusinessTimezoneRecord {
    const evaluation = evaluateAccountBusinessTimezoneTransaction(
        null,
        setInput(accountId, timezone, 0, "timezone-a", 10)
    );
    return successfulRecord(evaluation.result);
}

function updatedRecord(
    current: AccountBusinessTimezoneRecord,
    timezone: string,
    commandId: string,
    now: number
): AccountBusinessTimezoneRecord {
    const result = evaluateAccountBusinessTimezoneTransaction(
        current,
        setInput(
            current.accountId,
            timezone,
            current.revision,
            commandId,
            now
        )
    ).result;
    return successfulRecord(result);
}

function setInput(
    accountId: string,
    timezone: string,
    expectedRevision: number,
    sourceCommandId: string,
    now: number
): SetAccountBusinessTimezoneInput {
    return {
        accountId,
        timezone,
        expectedRevision,
        sourceCommandId,
        requestChecksum: calculateAccountBusinessTimezoneRequestChecksum({
            accountId,
            timezone,
            sourceCommandId
        }),
        now
    };
}

function successfulRecord(
    result: ReturnType<typeof evaluateAccountBusinessTimezoneTransaction>["result"]
): AccountBusinessTimezoneRecord {
    if (result.kind === "conflict") {
        throw new Error(result.code);
    }
    return result.record;
}

function expectStateConflict(
    action: () => unknown,
    code = "ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT"
): void {
    try {
        action();
        throw new Error("Expected account business timezone validation to fail.");
    } catch (error) {
        expect(error).toBeInstanceOf(AccountBusinessTimezoneConfigurationError);
        expect(error).toMatchObject({ code });
    }
}

function invoiceRequest(commandId: string): AllocateDocumentNumberRequest {
    return {
        schemaVersion: 1,
        accountId: ACCOUNT_ID,
        documentType: "invoice",
        commandType: "invoice.issue",
        commandId: `invoice-issue-${commandId}`,
        targetId: commandId,
        requestChecksum: REQUEST_CHECKSUM
    };
}

function allocation(
    result: Awaited<ReturnType<CanonicalDocumentNumberAllocationService["allocate"]>>
) {
    if (result.kind === "rejected" || result.kind === "conflict") {
        throw new Error(result.code);
    }
    return result.allocation;
}
