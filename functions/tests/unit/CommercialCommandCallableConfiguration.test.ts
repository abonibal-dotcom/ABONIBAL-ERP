import { describe, expect, it } from "vitest";
import { COMMERCIAL_CALLABLE_OPTIONS } from "../../src/callables/CommercialCommandCallables.js";
import { createRuntimeTrustedCommandHandlerRegistry } from "../../src/trusted/TrustedCommandHandlerRegistry.js";

describe("Commercial command callable configuration", () => {
    it("keeps App Check enforcement enabled for every exported callable", () => {
        expect(COMMERCIAL_CALLABLE_OPTIONS).toEqual({
            enforceAppCheck: true,
            region: "us-central1"
        });
    });

    it("keeps operational command handlers absent", () => {
        const registry = createRuntimeTrustedCommandHandlerRegistry();

        expect(registry.size).toBe(0);
        expect(registry.resolve("invoice.issue")).toBeNull();
        expect(registry.resolve("invoice.cancel")).toBeNull();
        expect(registry.resolve("invoiceReturn.execute")).toBeNull();
    });
});
