export interface AccountBusinessTimezoneProvider {
    getAccountBusinessTimezone(accountId: string): Promise<string | null>;
}

export class AccountBusinessTimezoneConfigurationError extends Error {
    constructor(
        public readonly code:
            | "ACCOUNT_BUSINESS_TIMEZONE_REQUIRED"
            | "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
            | "ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED"
            | "ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT"
    ) {
        super(code);
        this.name = "AccountBusinessTimezoneConfigurationError";
    }
}

export function requireValidIanaTimezone(value: string | null): string {
    if (value === null || value.trim().length === 0) {
        throw new AccountBusinessTimezoneConfigurationError(
            "ACCOUNT_BUSINESS_TIMEZONE_REQUIRED"
        );
    }

    const timezone = value.trim();
    if (
        timezone !== "UTC"
        && !/^[A-Za-z][A-Za-z0-9._+-]*(?:\/[A-Za-z][A-Za-z0-9._+-]*)+$/.test(
            timezone
        )
    ) {
        throw new AccountBusinessTimezoneConfigurationError(
            "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
        );
    }
    try {
        const resolved = new Intl.DateTimeFormat("en-US", {
            timeZone: timezone
        }).resolvedOptions().timeZone;
        if (!resolved) {
            throw new Error("Timezone did not resolve.");
        }
    } catch {
        throw new AccountBusinessTimezoneConfigurationError(
            "ACCOUNT_BUSINESS_TIMEZONE_INVALID"
        );
    }
    return timezone;
}

export function deriveBusinessDate(
    trustedTimestamp: number,
    timezone: string
): string {
    if (!Number.isFinite(trustedTimestamp) || trustedTimestamp < 0) {
        throw new Error("Trusted server timestamp is invalid.");
    }
    const validTimezone = requireValidIanaTimezone(timezone);
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: validTimezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date(trustedTimestamp));
    const year = part(parts, "year");
    const month = part(parts, "month");
    const day = part(parts, "day");
    return `${year}${month}${day}`;
}

function part(
    parts: Intl.DateTimeFormatPart[],
    type: "year" | "month" | "day"
): string {
    const value = parts.find(item => item.type === type)?.value;
    if (!value || !/^\d{2,4}$/.test(value)) {
        throw new Error("Trusted business date could not be derived.");
    }
    return value;
}
