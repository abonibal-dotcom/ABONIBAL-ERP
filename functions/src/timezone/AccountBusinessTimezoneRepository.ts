import type {
    AccountBusinessTimezoneRecord,
    SetAccountBusinessTimezoneInput,
    SetAccountBusinessTimezoneResult
} from "./AccountBusinessTimezoneRecord.js";

export interface AccountBusinessTimezoneRepository {
    find(accountId: string): Promise<AccountBusinessTimezoneRecord | null>;

    setForTrustedBootstrap(
        input: SetAccountBusinessTimezoneInput
    ): Promise<SetAccountBusinessTimezoneResult>;
}

export type AccountBusinessTimezoneReader =
    Pick<AccountBusinessTimezoneRepository, "find">;
