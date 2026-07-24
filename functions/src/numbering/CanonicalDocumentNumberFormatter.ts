import type { CanonicalDocumentType } from "./DocumentNumberTypes.js";

export function documentPrefix(documentType: CanonicalDocumentType): "INV" | "RET" {
    return documentType === "invoice" ? "INV" : "RET";
}

export function formatCanonicalDocumentNumber(
    documentType: CanonicalDocumentType,
    businessDate: string,
    sequence: number
): string {
    if (!/^\d{8}$/.test(businessDate)) {
        throw new Error("Business date must use YYYYMMDD.");
    }
    if (!Number.isInteger(sequence) || sequence <= 0) {
        throw new Error("Document sequence must be a positive integer.");
    }
    return `${documentPrefix(documentType)}-${businessDate}-${String(sequence).padStart(4, "0")}`;
}
