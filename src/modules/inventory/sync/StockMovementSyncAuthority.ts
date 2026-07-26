import type { SyncCloudAction } from "../../sync/SyncOperation";
import type { StockMovement } from "../StockMovement";

export const clientStockMovementCloudActions = [
    "openingBalance",
    "manualAdjustment",
    "reversal"
] as const satisfies readonly SyncCloudAction[];

export const trustedCommercialStockMovementCloudActions = [
    "trustedInvoiceIssue",
    "trustedInvoiceCancellation",
    "trustedInvoiceReturnExecution"
] as const satisfies readonly SyncCloudAction[];

export type ClientStockMovementCloudAction =
    typeof clientStockMovementCloudActions[number];

export type TrustedCommercialStockMovementCloudAction =
    typeof trustedCommercialStockMovementCloudActions[number];

export type StockMovementCloudAction =
    | ClientStockMovementCloudAction
    | TrustedCommercialStockMovementCloudAction;

export type StockMovementAuthorityErrorCode =
    | "STOCK_MOVEMENT_CLOUD_ACTION_REQUIRED"
    | "STOCK_MOVEMENT_AUTHORITY_CONFLICT"
    | "STOCK_MOVEMENT_CLIENT_ROUTE_NOT_CONFIGURED"
    | "TRUSTED_COMMERCIAL_MOVEMENT_REQUIRED";

export class StockMovementAuthorityError extends Error {
    public readonly code: StockMovementAuthorityErrorCode;

    public constructor(code: StockMovementAuthorityErrorCode) {
        super(code);
        this.name = "StockMovementAuthorityError";
        this.code = code;
    }
}

export function clientStockMovementCloudActionFor(
    movement: StockMovement
): ClientStockMovementCloudAction {
    if (movement.type === "opening_balance") {
        assertStockMovementCloudAction(movement, "openingBalance");
        return "openingBalance";
    }

    if (movement.type === "manual_adjustment") {
        assertStockMovementCloudAction(movement, "manualAdjustment");
        return "manualAdjustment";
    }

    if (movement.type === "reversal") {
        assertStockMovementCloudAction(movement, "reversal");
        return "reversal";
    }

    if (
        movement.type === "sale_deduction"
        || movement.type === "sale_return"
    ) {
        throw new StockMovementAuthorityError(
            "TRUSTED_COMMERCIAL_MOVEMENT_REQUIRED"
        );
    }

    throw new StockMovementAuthorityError(
        "STOCK_MOVEMENT_CLIENT_ROUTE_NOT_CONFIGURED"
    );
}

export function assertClientStockMovementCloudAction(
    movement: StockMovement,
    cloudAction: string | undefined
): asserts cloudAction is ClientStockMovementCloudAction {
    if (!cloudAction) {
        throw new StockMovementAuthorityError(
            "STOCK_MOVEMENT_CLOUD_ACTION_REQUIRED"
        );
    }

    if (!isClientStockMovementCloudAction(cloudAction)) {
        throw new StockMovementAuthorityError(
            isTrustedCommercialStockMovementCloudAction(cloudAction)
                ? "TRUSTED_COMMERCIAL_MOVEMENT_REQUIRED"
                : "STOCK_MOVEMENT_AUTHORITY_CONFLICT"
        );
    }

    assertStockMovementCloudAction(movement, cloudAction);
}

export function assertStockMovementCloudAction(
    movement: StockMovement,
    cloudAction: StockMovementCloudAction
): void {
    if (!isStockMovementCloudAction(cloudAction)) {
        throw new StockMovementAuthorityError(
            "STOCK_MOVEMENT_AUTHORITY_CONFLICT"
        );
    }

    const valid = cloudAction === "openingBalance"
        ? movement.type === "opening_balance"
            && movement.referenceType === "opening_balance"
        : cloudAction === "manualAdjustment"
            ? movement.type === "manual_adjustment"
                && movement.referenceType === "manual"
            : cloudAction === "reversal"
                ? movement.type === "reversal"
                    && movement.referenceType === "movement_reversal"
                    && isText(movement.reversalOfMovementId)
                    && movement.referenceId === movement.reversalOfMovementId
                : cloudAction === "trustedInvoiceIssue"
                    ? isTrustedInvoiceIssueMovement(movement)
                    : cloudAction === "trustedInvoiceCancellation"
                        ? isTrustedInvoiceCancellationMovement(movement)
                        : isTrustedInvoiceReturnExecutionMovement(movement);

    if (!valid) {
        throw new StockMovementAuthorityError(
            "STOCK_MOVEMENT_AUTHORITY_CONFLICT"
        );
    }
}

export function isStockMovementCloudAction(
    value: unknown
): value is StockMovementCloudAction {
    return isClientStockMovementCloudAction(value)
        || isTrustedCommercialStockMovementCloudAction(value);
}

export function isClientStockMovementCloudAction(
    value: unknown
): value is ClientStockMovementCloudAction {
    return typeof value === "string"
        && clientStockMovementCloudActions.some(action => action === value);
}

export function isTrustedCommercialStockMovementCloudAction(
    value: unknown
): value is TrustedCommercialStockMovementCloudAction {
    return typeof value === "string"
        && trustedCommercialStockMovementCloudActions.some(
            action => action === value
        );
}

function isTrustedInvoiceIssueMovement(movement: StockMovement): boolean {
    return movement.type === "sale_deduction"
        && movement.referenceType === "invoice"
        && isText(movement.referenceId)
        && metadataText(movement, "commandId") !== null
        && metadataText(movement, "invoiceId") === movement.referenceId
        && metadataText(movement, "invoiceLineId") !== null;
}

function isTrustedInvoiceCancellationMovement(
    movement: StockMovement
): boolean {
    return movement.type === "sale_return"
        && movement.referenceType === "invoice_return"
        && isText(movement.referenceId)
        && metadataText(movement, "commandId") !== null
        && metadataText(movement, "reversalOfInvoiceId") === movement.referenceId
        && metadataText(movement, "reversalOfInvoiceLineId") !== null
        && metadataText(movement, "originalStockMovementId") !== null;
}

function isTrustedInvoiceReturnExecutionMovement(
    movement: StockMovement
): boolean {
    return movement.type === "sale_return"
        && movement.referenceType === "invoice_return"
        && isText(movement.referenceId)
        && metadataText(movement, "commandId") !== null
        && metadataText(movement, "invoiceReturnId") === movement.referenceId
        && metadataText(movement, "invoiceReturnLineId") !== null
        && metadataText(movement, "originalStockMovementId") !== null;
}

function metadataText(
    movement: StockMovement,
    key: string
): string | null {
    const value = movement.metadata?.[key];

    return isText(value) ? value.trim() : null;
}

function isText(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
}
