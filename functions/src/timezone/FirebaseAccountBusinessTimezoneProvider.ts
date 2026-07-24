import type {
    AccountBusinessTimezoneProvider
} from "../numbering/AccountBusinessTimezoneProvider.js";
import {
    AccountBusinessTimezoneConfigurationError
} from "../numbering/AccountBusinessTimezoneProvider.js";
import type {
    AccountBusinessTimezoneReader
} from "./AccountBusinessTimezoneRepository.js";

export class FirebaseAccountBusinessTimezoneProvider
implements AccountBusinessTimezoneProvider {
    constructor(
        private readonly repository: AccountBusinessTimezoneReader
    ) {}

    async getAccountBusinessTimezone(accountId: string): Promise<string> {
        const record = await this.repository.find(accountId);
        if (!record) {
            throw new AccountBusinessTimezoneConfigurationError(
                "ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED"
            );
        }
        return record.timezone;
    }
}
