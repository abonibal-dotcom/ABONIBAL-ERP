import type { FirebaseApp } from "firebase/app";
import {
    connectFunctionsEmulator,
    getFunctions,
    type Functions
} from "firebase/functions";

import {
    getBrowserFirebaseAppCheckReadiness,
    type FirebaseAppCheckReadiness
} from "../app-check/FirebaseAppCheckBootstrap.ts";

export type TrustedFunctionsClientFailureCode =
    | "APP_CHECK_NOT_CONFIGURED"
    | "APP_CHECK_INITIALIZATION_FAILED"
    | "APP_CHECK_DEBUG_MODE_DENIED"
    | "APP_CHECK_NOT_READY"
    | "FIREBASE_APP_NOT_AVAILABLE"
    | "FUNCTIONS_EMULATOR_NOT_ALLOWED";

export interface TrustedFunctionsClientOptions {
    region?: string;
    development?: boolean;
    emulator?: {
        host: string;
        port: number;
    };
}

export interface TrustedFunctionsSdkAdapter {
    create(app: FirebaseApp, region: string): Functions;
    connectEmulator(client: Functions, host: string, port: number): void;
}

export class TrustedFunctionsClientUnavailableError extends Error {
    public readonly code: TrustedFunctionsClientFailureCode;

    public constructor(code: TrustedFunctionsClientFailureCode) {
        super(`Trusted Functions client is unavailable: ${code}.`);
        this.name = "TrustedFunctionsClientUnavailableError";
        this.code = code;
    }
}

const firebaseFunctionsSdkAdapter: TrustedFunctionsSdkAdapter = {
    create(app, region) {
        return getFunctions(app, region);
    },
    connectEmulator(client, host, port) {
        connectFunctionsEmulator(client, host, port);
    }
};

export class TrustedFunctionsClientFactory {
    private readonly adapter: TrustedFunctionsSdkAdapter;
    private client: Functions | null = null;

    public constructor(
        adapter: TrustedFunctionsSdkAdapter = firebaseFunctionsSdkAdapter
    ) {
        this.adapter = adapter;
    }

    public create(
        app: FirebaseApp | null,
        readiness: FirebaseAppCheckReadiness,
        options: TrustedFunctionsClientOptions = {}
    ): Functions {
        if (!app) {
            throw new TrustedFunctionsClientUnavailableError(
                "FIREBASE_APP_NOT_AVAILABLE"
            );
        }

        assertAppCheckReady(readiness);

        if (this.client) {
            return this.client;
        }

        const emulator = options.emulator;

        if (emulator && options.development !== true) {
            throw new TrustedFunctionsClientUnavailableError(
                "FUNCTIONS_EMULATOR_NOT_ALLOWED"
            );
        }

        const client = this.adapter.create(app, options.region ?? "us-central1");

        if (emulator) {
            this.adapter.connectEmulator(client, emulator.host, emulator.port);
        }

        this.client = client;
        return client;
    }
}

const trustedFunctionsClientFactory = new TrustedFunctionsClientFactory();

export function createTrustedFunctionsClient(
    app: FirebaseApp | null,
    options: TrustedFunctionsClientOptions = {}
): Functions {
    return trustedFunctionsClientFactory.create(
        app,
        getBrowserFirebaseAppCheckReadiness(),
        options
    );
}

function assertAppCheckReady(readiness: FirebaseAppCheckReadiness): void {
    if (readiness.status === "ready") {
        return;
    }

    if (readiness.status === "not_configured") {
        throw new TrustedFunctionsClientUnavailableError(
            "APP_CHECK_NOT_CONFIGURED"
        );
    }

    if (readiness.status === "failed") {
        throw new TrustedFunctionsClientUnavailableError(readiness.failureCode);
    }

    throw new TrustedFunctionsClientUnavailableError("APP_CHECK_NOT_READY");
}
