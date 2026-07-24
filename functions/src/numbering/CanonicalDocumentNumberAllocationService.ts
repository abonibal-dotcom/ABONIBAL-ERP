import type { CanonicalDocumentNumberProof } from "../publication/CommercialPublicationTypes.js";
import type { AccountBusinessTimezoneProvider } from "./AccountBusinessTimezoneProvider.js";
import {
    AccountBusinessTimezoneConfigurationError,
    deriveBusinessDate,
    requireValidIanaTimezone
} from "./AccountBusinessTimezoneProvider.js";
import type { DocumentNumberAllocationRepository } from "./DocumentNumberAllocationRepository.js";
import {
    validateRequest
} from "./DocumentNumberAllocationTransaction.js";
import type {
    AllocateDocumentNumberRequest,
    CanonicalDocumentNumberAllocation,
    DocumentNumberAllocationResult
} from "./DocumentNumberTypes.js";

export class CanonicalDocumentNumberAllocationService {
    constructor(
        private readonly repository: DocumentNumberAllocationRepository,
        private readonly timezones: AccountBusinessTimezoneProvider,
        private readonly now: () => number = () => Date.now()
    ) {}

    async allocate(
        request: AllocateDocumentNumberRequest
    ): Promise<DocumentNumberAllocationResult> {
        const requestError = validateRequest(request);
        if (requestError) {
            return { kind: "rejected", code: requestError };
        }

        let timezone: string;
        try {
            timezone = requireValidIanaTimezone(
                await this.timezones.getAccountBusinessTimezone(request.accountId)
            );
        } catch (error) {
            if (error instanceof AccountBusinessTimezoneConfigurationError) {
                return { kind: "rejected", code: error.code };
            }
            throw error;
        }

        const now = this.now();
        return this.repository.allocate({
            request,
            timezone,
            businessDate: deriveBusinessDate(now, timezone),
            now
        });
    }
}

export function allocationToCanonicalDocumentNumberProof(
    allocation: CanonicalDocumentNumberAllocation
): CanonicalDocumentNumberProof {
    return {
        schemaVersion: 1,
        allocationId: allocation.allocationId,
        accountId: allocation.accountId,
        documentType: allocation.documentType,
        commandType: allocation.commandType,
        targetId: allocation.targetId,
        documentNumber: allocation.documentNumber,
        businessDate: allocation.businessDate,
        timezone: allocation.timezone,
        sequence: allocation.sequence,
        requestChecksum: allocation.requestChecksum,
        allocatedAt: allocation.allocatedAt,
        allocationChecksum: allocation.allocationChecksum
    };
}
