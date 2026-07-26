import { readFileSync } from "node:fs";
import {
    assertFails,
    assertSucceeds,
    initializeTestEnvironment,
    type RulesTestContext
} from "@firebase/rules-unit-testing";
import { get, ref, remove, set, update } from "firebase/database";

const projectId = "abonibal-erp-test";
const ownAccount = "authority-rules-account-a";
const foreignAccount = "authority-rules-account-b";
const memberUid = "authority-rules-member-a";
const rules = readFileSync("database.test.rules.json", "utf8");
const environment = await initializeTestEnvironment({
    projectId,
    database: { host: "127.0.0.1", port: 9001, rules }
});
let passed = 0;

async function pass(name: string, action: () => Promise<unknown>): Promise<void> {
    await action();
    passed += 1;
    console.log(`PASS ${passed}: ${name}`);
}

function movementEnvelope(
    accountId: string,
    movementId: string,
    operationId: string,
    type: string,
    referenceType: string,
    metadata?: Record<string, unknown>
): Record<string, unknown> {
    return {
        data: {
            id: movementId,
            accountId,
            productId: "authority-rules-product",
            type,
            quantityDelta: type === "sale_deduction" ? -1 : 1,
            reason: `Rules authority ${type}`,
            referenceType,
            referenceId: "authority-reference",
            createdAt: "2026-07-26T08:00:00.000Z",
            createdBy: "logical-user",
            ledgerSemanticsVersion: 2,
            ...(metadata ? { metadata } : {})
        },
        meta: {
            schemaVersion: 1,
            revision: 1,
            immutable: true,
            serverUpdatedAt: 1_785_052_800_000,
            lastOperationId: operationId,
            idempotencyKey: `stockMovement:append:${movementId}`,
            writeSetChecksum: `checksum-${movementId}`
        }
    };
}

function receipt(
    movementId: string,
    operationId: string
): Record<string, unknown> {
    return {
        operationId,
        idempotencyKey: `stockMovement:append:${movementId}`,
        state: "acknowledged",
        module: "stockMovements",
        recordId: movementId,
        resultRevision: 1,
        checksum: `checksum-${movementId}`,
        serverAppliedAt: 1_785_052_800_000
    };
}

async function append(
    context: RulesTestContext,
    accountId: string,
    movementId: string,
    type: string,
    referenceType: string,
    metadata?: Record<string, unknown>
): Promise<void> {
    const operationId = `operation-${movementId}`;
    await update(ref(context.database(), `accounts/${accountId}`), {
        [`stockMovements/${movementId}`]: movementEnvelope(
            accountId,
            movementId,
            operationId,
            type,
            referenceType,
            metadata
        ),
        [`_sync/operations/${operationId}`]: receipt(movementId, operationId)
    });
}

try {
    await environment.withSecurityRulesDisabled(async context => {
        await set(
            ref(context.database(), `accountMembers/${ownAccount}/${memberUid}`),
            true
        );
    });

    const member = environment.authenticatedContext(memberUid);
    const unauthenticated = environment.unauthenticatedContext();

    await pass("own member opening balance create allowed", () => assertSucceeds(
        append(member, ownAccount, "opening", "opening_balance", "opening_balance")
    ));
    await pass("own member manual adjustment create allowed", () => assertSucceeds(
        append(member, ownAccount, "adjustment", "manual_adjustment", "manual")
    ));
    await pass("own member reversal create allowed", () => assertSucceeds(
        append(member, ownAccount, "reversal", "reversal", "movement_reversal")
    ));
    await pass("own member sale deduction denied", () => assertFails(
        append(member, ownAccount, "sale-deduction", "sale_deduction", "invoice")
    ));
    await pass("own member sale return denied", () => assertFails(
        append(member, ownAccount, "sale-return", "sale_return", "invoice_return")
    ));
    await pass("spoofed trusted sale deduction denied", () => assertFails(
        append(
            member,
            ownAccount,
            "spoof-deduction",
            "sale_deduction",
            "invoice",
            { trusted: true, publisher: "admin", trustedSource: "invoice" }
        )
    ));
    await pass("spoofed admin sale return denied", () => assertFails(
        append(
            member,
            ownAccount,
            "spoof-return",
            "sale_return",
            "invoice_return",
            { trusted: true, isAdmin: true, source: "trusted" }
        )
    ));
    await pass("foreign account movement denied", () => assertFails(
        append(
            member,
            foreignAccount,
            "foreign-adjustment",
            "manual_adjustment",
            "manual"
        )
    ));
    await pass("unauthenticated movement denied", () => assertFails(
        append(
            unauthenticated,
            ownAccount,
            "unauth-adjustment",
            "manual_adjustment",
            "manual"
        )
    ));
    await pass("existing movement update denied", () => assertFails(
        set(
            ref(member.database(), `accounts/${ownAccount}/stockMovements/adjustment`),
            movementEnvelope(
                ownAccount,
                "adjustment",
                "operation-adjustment-update",
                "manual_adjustment",
                "manual"
            )
        )
    ));
    await pass("existing movement delete denied", () => assertFails(
        remove(ref(member.database(), `accounts/${ownAccount}/stockMovements/adjustment`))
    ));
    await pass("admin synthetic commercial publication bypasses client rules", async () => {
        await environment.withSecurityRulesDisabled(async context => {
            await append(
                context,
                ownAccount,
                "admin-sale-deduction",
                "sale_deduction",
                "invoice",
                { commandId: "trusted-command" }
            );
        });
        await assertSucceeds(get(ref(
            member.database(),
            `accounts/${ownAccount}/stockMovements/admin-sale-deduction`
        )));
    });
    await pass("client receipt/allocation/number/commit paths remain denied", async () => {
        for (const path of [
            `accounts/${ownAccount}/commercialCommandReceipts/client`,
            `accounts/${ownAccount}/returnAllocations/client`,
            `accounts/${ownAccount}/documentNumbers/client`,
            `accounts/${ownAccount}/commercialPublications/client`
        ]) {
            await assertFails(set(ref(member.database(), path), { value: true }));
        }
    });

    console.log(JSON.stringify({
        mission: "V1-SYNC-007ID",
        result: "PASS",
        checks: `${passed}/${passed}`,
        clientOpeningBalance: "PASS",
        clientManualAdjustment: "PASS",
        clientReversal: "PASS",
        clientSaleDeduction: "DENIED",
        clientSaleReturn: "DENIED",
        spoofedTrustedMetadata: "DENIED",
        adminSyntheticPublication: "PASS",
        foreignAccount: "DENIED",
        unauthenticated: "DENIED",
        update: "DENIED",
        delete: "DENIED",
        firebaseProject: projectId,
        rulesDeployed: false,
        productionTouched: false
    }));
} finally {
    await environment.cleanup();
}
