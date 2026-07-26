import { readFileSync } from "node:fs";
import type { StockMovement } from "../src/modules/inventory/StockMovement.ts";
import {
    assertClientStockMovementCloudAction,
    clientStockMovementCloudActions,
    clientStockMovementCloudActionFor,
    StockMovementAuthorityError,
    trustedCommercialStockMovementCloudActions
} from "../src/modules/inventory/sync/StockMovementSyncAuthority.ts";
import {
    buildClientStockMovementAppendOperation,
    buildInvoiceCancellationStockMovementAppendOperation,
    buildInvoiceIssueStockMovementAppendOperation,
    buildInvoiceReturnExecutionStockMovementAppendOperation,
    buildStockMovementAppendOperation
} from "../src/modules/inventory/sync/StockMovementSyncOperation.ts";
import {
    StockMovementSyncOperationTransport,
    type StockMovementRealtimeStore
} from "../src/modules/inventory/sync/StockMovementSyncOperationTransport.ts";
import { SyncTransportError } from "../src/modules/sync/SyncContracts.ts";
import {
    createPendingSyncOperation,
    type SyncOperation,
    type SyncOperationInput
} from "../src/modules/sync/SyncOperation.ts";
import {
    buildGroupedSyncOperationInputs,
    isGroupedOperationCloudEligible
} from "../src/modules/sync/SyncOperationGroup.ts";
import { SyncCloudCapabilityRegistry } from "../src/modules/sync/services/SyncCloudCapabilityRegistry.ts";
import { SyncOperationTransportRegistry } from "../src/modules/sync/services/SyncOperationTransportRegistry.ts";

const accountId = "authority-account";
const timestamp = "2026-07-26T08:00:00.000Z";
const checksum = "a".repeat(64);
let passed = 0;

class MemoryStore implements StockMovementRealtimeStore {
    public reads = 0;
    public writes = 0;

    public async read<T>(): Promise<T | null> {
        this.reads += 1;
        return null;
    }

    public async updateChildren(): Promise<void> {
        this.writes += 1;
    }

    public serverTimestampValue(): object {
        return { ".sv": "timestamp" };
    }
}

function movement(
    id: string,
    type: StockMovement["type"],
    referenceType: StockMovement["referenceType"],
    metadata?: Record<string, unknown>
): StockMovement {
    return {
        id,
        accountId,
        productId: `product-${id}`,
        type,
        quantityDelta: type === "sale_deduction" ? -2 : 2,
        reason: `Authority check ${id}`,
        referenceType,
        referenceId: referenceType === "movement_reversal"
            ? "movement-original"
            : referenceType === "invoice"
                ? "invoice-a"
                : referenceType === "invoice_return"
                    ? metadata?.invoiceReturnId as string
                        ?? metadata?.reversalOfInvoiceId as string
                        ?? "invoice-a"
                    : `reference-${id}`,
        createdAt: timestamp,
        createdBy: "logical-user",
        ledgerSemanticsVersion: 2,
        ...(referenceType === "movement_reversal"
            ? { reversalOfMovementId: "movement-original" }
            : {}),
        ...(metadata ? { metadata } : {})
    };
}

function issueMovement(id = "sale-issue"): StockMovement {
    return movement(id, "sale_deduction", "invoice", {
        commandId: "invoice-issue-invoice-a",
        invoiceId: "invoice-a",
        invoiceLineId: "invoice-line-a"
    });
}

function cancellationMovement(id = "sale-cancel"): StockMovement {
    return movement(id, "sale_return", "invoice_return", {
        commandId: "invoice-cancel-invoice-a",
        reversalOfInvoiceId: "invoice-a",
        reversalOfInvoiceLineId: "invoice-line-a",
        originalStockMovementId: "sale-invoice-a-invoice-line-a"
    });
}

function returnExecutionMovement(id = "sale-return"): StockMovement {
    return movement(id, "sale_return", "invoice_return", {
        commandId: "invoice-return-execute-return-a",
        invoiceReturnId: "return-a",
        invoiceReturnLineId: "return-line-a",
        originalStockMovementId: "sale-invoice-a-invoice-line-a"
    });
}

function pending(input: SyncOperationInput): SyncOperation {
    return {
        ...createPendingSyncOperation(input),
        localApplyState: "applied",
        localAppliedAt: timestamp
    };
}

function basicOperation(
    operationId: string,
    module: SyncOperationInput["module"],
    operationType: SyncOperationInput["operationType"],
    cloudAction?: string
): SyncOperationInput {
    return {
        operationId,
        accountId,
        module,
        recordId: operationId,
        operationType,
        ...(cloudAction ? { cloudAction } : {}),
        idempotencyKey: operationId,
        writeSetChecksum: checksum,
        safePayload: { intended: { id: operationId, accountId } },
        createdAt: timestamp
    };
}

function grouped(
    groupId: string,
    members: SyncOperationInput[]
): SyncOperation[] {
    return buildGroupedSyncOperationInputs({
        groupId,
        groupType: groupId,
        members: members.map((operation, index) => ({
            operation,
            groupSequence: index + 1,
            requiredForLocalCompletion: true
        }))
    }).map(pending);
}

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        throw new Error(message);
    }
}

function expectAuthorityError(
    action: () => unknown,
    code: StockMovementAuthorityError["code"]
): void {
    try {
        action();
    } catch (error) {
        assert(
            error instanceof StockMovementAuthorityError
                && error.code === code,
            `Expected ${code}.`
        );
        return;
    }

    throw new Error(`Expected ${code}.`);
}

async function expectTransportBlocked(
    transport: StockMovementSyncOperationTransport,
    operation: SyncOperation,
    store: MemoryStore
): Promise<void> {
    const readsBefore = store.reads;
    const writesBefore = store.writes;

    try {
        await transport.execute(operation);
    } catch (error) {
        assert(error instanceof SyncTransportError, "Expected transport denial.");
        assert(store.reads === readsBefore, "Denied route reached a network read.");
        assert(store.writes === writesBefore, "Denied route reached a network write.");
        return;
    }

    throw new Error("Expected StockMovement route to be blocked.");
}

async function pass(
    name: string,
    action: () => void | Promise<void>
): Promise<void> {
    await action();
    passed += 1;
    console.log(`PASS ${passed}: ${name}`);
}

const opening = movement("opening-a", "opening_balance", "opening_balance");
const adjustment = movement("adjustment-a", "manual_adjustment", "manual");
const reversal = movement("reversal-a", "reversal", "movement_reversal");
const issue = issueMovement();
const cancellation = cancellationMovement();
const returnExecution = returnExecutionMovement();

await pass("client movement types map to exact actions", () => {
    assert(clientStockMovementCloudActionFor(opening) === "openingBalance", "Opening action mismatch.");
    assert(clientStockMovementCloudActionFor(adjustment) === "manualAdjustment", "Adjustment action mismatch.");
    assert(clientStockMovementCloudActionFor(reversal) === "reversal", "Reversal action mismatch.");
});

await pass("commercial movement types require trusted routes", () => {
    expectAuthorityError(
        () => buildClientStockMovementAppendOperation(issue, timestamp),
        "TRUSTED_COMMERCIAL_MOVEMENT_REQUIRED"
    );
    expectAuthorityError(
        () => buildClientStockMovementAppendOperation(cancellation, timestamp),
        "TRUSTED_COMMERCIAL_MOVEMENT_REQUIRED"
    );
});

await pass("trusted commercial builders assign exact actions", () => {
    assert(
        buildInvoiceIssueStockMovementAppendOperation(issue, timestamp).cloudAction
            === "trustedInvoiceIssue",
        "Invoice issue action mismatch."
    );
    assert(
        buildInvoiceCancellationStockMovementAppendOperation(cancellation, timestamp).cloudAction
            === "trustedInvoiceCancellation",
        "Invoice cancellation action mismatch."
    );
    assert(
        buildInvoiceReturnExecutionStockMovementAppendOperation(returnExecution, timestamp).cloudAction
            === "trustedInvoiceReturnExecution",
        "InvoiceReturn execution action mismatch."
    );
});

await pass("type and action mismatches are rejected before enqueue", () => {
    expectAuthorityError(
        () => assertClientStockMovementCloudAction(adjustment, "openingBalance"),
        "STOCK_MOVEMENT_AUTHORITY_CONFLICT"
    );
    expectAuthorityError(
        () => buildStockMovementAppendOperation(
            returnExecution,
            timestamp,
            "trustedInvoiceCancellation"
        ),
        "STOCK_MOVEMENT_AUTHORITY_CONFLICT"
    );
});

const capabilities = new SyncCloudCapabilityRegistry();
capabilities.register("products", ["create"]);
capabilities.register("invoices", ["update"]);
capabilities.registerSpecific(
    "invoiceReturns",
    "update",
    ["updateRecorded"]
);
capabilities.registerSpecific(
    "stockMovements",
    "append",
    clientStockMovementCloudActions
);

const store = new MemoryStore();
const stockTransport = new StockMovementSyncOperationTransport(
    store,
    () => "abonibal-erp-test"
);
const transports = new SyncOperationTransportRegistry();

for (const cloudAction of clientStockMovementCloudActions) {
    transports.registerSpecific(
        "stockMovements",
        "append",
        cloudAction,
        stockTransport
    );
}

await pass("only exact client capabilities and transports are registered", () => {
    for (const value of [opening, adjustment, reversal]) {
        const operation = pending(
            buildClientStockMovementAppendOperation(value, timestamp)
        );
        assert(capabilities.supports(operation), "Client capability is missing.");
        assert(transports.supports(operation), "Client transport is missing.");
    }

    const generic = pending(buildStockMovementAppendOperation(adjustment, timestamp));
    assert(!capabilities.supports(generic), "Generic append capability is present.");
    assert(!transports.supports(generic), "Generic append transport is present.");

    for (const input of [
        buildInvoiceIssueStockMovementAppendOperation(issue, timestamp),
        buildInvoiceCancellationStockMovementAppendOperation(cancellation, timestamp),
        buildInvoiceReturnExecutionStockMovementAppendOperation(returnExecution, timestamp)
    ]) {
        const operation = pending(input);
        assert(!capabilities.supports(operation), "Trusted browser capability is present.");
        assert(!transports.supports(operation), "Trusted browser transport is present.");
    }
});

await pass("valid client route writes once", async () => {
    const result = await stockTransport.execute(pending(
        buildClientStockMovementAppendOperation(adjustment, timestamp)
    ));
    assert(result.kind === "acknowledged", "Client route was not acknowledged.");
    assert(store.writes === 1, "Client route did not perform exactly one write.");
});

await pass("legacy and mismatched routes are blocked before network access", async () => {
    await expectTransportBlocked(
        stockTransport,
        pending(buildStockMovementAppendOperation(adjustment, timestamp)),
        store
    );
    await expectTransportBlocked(
        stockTransport,
        pending(buildInvoiceIssueStockMovementAppendOperation(issue, timestamp)),
        store
    );
    const mismatch = pending(buildStockMovementAppendOperation(adjustment, timestamp));
    mismatch.cloudAction = "openingBalance";
    await expectTransportBlocked(stockTransport, mismatch, store);
});

await pass("product opening group remains cloud capable", () => {
    const group = grouped("product-opening-group", [
        basicOperation("product-create", "products", "create"),
        buildClientStockMovementAppendOperation(opening, timestamp)
    ]);
    assert(group.every(operation => capabilities.supports(operation)), "Opening group capability is incomplete.");
    assert(
        isGroupedOperationCloudEligible(group[0], group, operation =>
            capabilities.supports(operation) && (
                operation.module !== "stockMovements"
                || transports.supports(operation)
            )
        ),
        "Opening group first member is not eligible."
    );
});

await pass("all commercial groups remain cloud blocked", () => {
    const issueGroup = grouped("invoice-issue-group", [
        basicOperation("invoice-issue", "invoices", "update"),
        buildInvoiceIssueStockMovementAppendOperation(issue, timestamp)
    ]);
    const cancellationGroup = grouped("invoice-cancel-group", [
        basicOperation("invoice-cancel", "invoices", "update"),
        buildInvoiceCancellationStockMovementAppendOperation(cancellation, timestamp)
    ]);
    const returnGroup = grouped("invoice-return-group", [
        basicOperation(
            "invoice-return-execute",
            "invoiceReturns",
            "update",
            "execute"
        ),
        buildInvoiceReturnExecutionStockMovementAppendOperation(
            returnExecution,
            timestamp
        )
    ]);

    for (const group of [issueGroup, cancellationGroup, returnGroup]) {
        assert(
            !isGroupedOperationCloudEligible(
                group[0],
                group,
                operation => capabilities.supports(operation)
                    && transports.supports(operation)
            ),
            "Commercial group became cloud eligible."
        );
    }
});

await pass("Container has no generic or trusted StockMovement registration", () => {
    const source = readFileSync("src/core/Container.ts", "utf8");
    assert(
        !source.includes('register("stockMovements", ["append"])'),
        "Generic StockMovement capability remains registered."
    );
    assert(
        !source.includes('register(\n            ["stockMovements"]'),
        "Generic StockMovement transport remains registered."
    );
    for (const action of trustedCommercialStockMovementCloudActions) {
        assert(
            !source.includes(`"${action}"`),
            `Trusted action ${action} is registered in the browser Container.`
        );
    }
});

console.log(JSON.stringify({
    mission: "V1-SYNC-007ID",
    result: "PASS",
    checks: `${passed}/${passed}`,
    exactClientRoutes: clientStockMovementCloudActions,
    trustedRoutesRegistered: false,
    genericCapabilityRegistered: false,
    genericTransportRegistered: false,
    productOpeningGroupCloudCapable: true,
    issueGroupCloudCapable: false,
    cancellationGroupCloudCapable: false,
    returnExecutionGroupCloudCapable: false,
    commercialDispatchCount: 0,
    commercialLeakCount: 0,
    operationalWrites: 0,
    migrationBackfill: "NONE",
    productionTouched: false
}));
