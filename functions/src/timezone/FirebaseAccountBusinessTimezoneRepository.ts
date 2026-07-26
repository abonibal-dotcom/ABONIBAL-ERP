import type { Database, Reference } from "firebase-admin/database";
import type {
    AccountBusinessTimezoneRepository
} from "./AccountBusinessTimezoneRepository.js";
import {
    accountBusinessTimezonePath,
    evaluateAccountBusinessTimezoneTransaction,
    parseAccountBusinessTimezoneRecord,
    type AccountBusinessTimezoneRecord,
    type SetAccountBusinessTimezoneInput,
    type SetAccountBusinessTimezoneResult
} from "./AccountBusinessTimezoneRecord.js";

export class FirebaseAccountBusinessTimezoneRepository
implements AccountBusinessTimezoneRepository {
    constructor(private readonly database: Database) {}

    async find(
        accountId: string
    ): Promise<AccountBusinessTimezoneRecord | null> {
        const snapshot = await this.reference(accountId).get();
        if (!snapshot.exists()) {
            return null;
        }
        return parseAccountBusinessTimezoneRecord(
            snapshot.val(),
            accountId
        );
    }

    async setForTrustedBootstrap(
        input: SetAccountBusinessTimezoneInput
    ): Promise<SetAccountBusinessTimezoneResult> {
        const reference = this.reference(input.accountId);
        let verifiedBaseline: unknown = null;
        if (input.expectedRevision > 0) {
            // Admin transactions may first observe an empty local cache.
            // Seed that pass with the validated immutable baseline; any
            // different server value is still retried and re-evaluated.
            const baseline = await reference.once("value");
            if (!baseline.exists()) {
                return evaluateAccountBusinessTimezoneTransaction(
                    null,
                    input
                ).result;
            }
            verifiedBaseline = parseAccountBusinessTimezoneRecord(
                baseline.val(),
                input.accountId
            );
        }

        let last = evaluateAccountBusinessTimezoneTransaction(null, input);
        const transaction = await reference.transaction(
            currentValue => {
                last = evaluateAccountBusinessTimezoneTransaction(
                    currentValue ?? verifiedBaseline,
                    input
                );
                return last.nextRecord ?? undefined;
            },
            undefined,
            false
        );

        if (transaction.committed) {
            return last.result;
        }

        const final = evaluateAccountBusinessTimezoneTransaction(
            transaction.snapshot.val(),
            input
        );
        if (final.nextRecord !== null) {
            throw new Error(
                "Account business timezone transaction stopped before persistence."
            );
        }
        return final.result;
    }

    private reference(accountId: string): Reference {
        return this.database.ref(accountBusinessTimezonePath(accountId));
    }
}
