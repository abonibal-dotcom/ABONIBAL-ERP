import { readFileSync } from "node:fs";
import type { FirebaseApp } from "firebase/app";
import type { AppCheck } from "firebase/app-check";
import type { Functions } from "firebase/functions";

import {
    FirebaseAppCheckBootstrap,
    type FirebaseAppCheckEnvironment,
    type FirebaseAppCheckRuntime,
    type FirebaseAppCheckSdkAdapter
} from "../src/modules/firebase/app-check/FirebaseAppCheckBootstrap.ts";
import {
    TrustedFunctionsClientFactory,
    TrustedFunctionsClientUnavailableError,
    type TrustedFunctionsSdkAdapter
} from "../src/modules/firebase/functions/TrustedFunctionsClientFactory.ts";

const fakeApp = {} as FirebaseApp;
const fakeAppCheck = {} as AppCheck;
const fakeFunctions = {} as Functions;
const validEnvironment: FirebaseAppCheckEnvironment = {
    VITE_FIREBASE_APPCHECK_RECAPTCHA_ENTERPRISE_SITE_KEY: "public-test-site-key"
};
const productionRuntime: FirebaseAppCheckRuntime = {
    development: false,
    production: true
};
const developmentRuntime: FirebaseAppCheckRuntime = {
    development: true,
    production: false
};

class FakeAppCheckAdapter implements FirebaseAppCheckSdkAdapter {
    public calls = 0;
    public autoRefreshValues: boolean[] = [];
    public shouldFail = false;

    public initialize(
        _app: FirebaseApp,
        _siteKey: string,
        isTokenAutoRefreshEnabled: true
    ): AppCheck {
        this.calls += 1;
        this.autoRefreshValues.push(isTokenAutoRefreshEnabled);

        if (this.shouldFail) {
            throw new Error("Synthetic provider failure.");
        }

        return fakeAppCheck;
    }
}

class FakeFunctionsAdapter implements TrustedFunctionsSdkAdapter {
    public createCalls = 0;
    public emulatorCalls = 0;

    public create(_app: FirebaseApp, _region: string): Functions {
        this.createCalls += 1;
        return fakeFunctions;
    }

    public connectEmulator(
        _client: Functions,
        _host: string,
        _port: number
    ): void {
        this.emulatorCalls += 1;
    }
}

const checks: Array<{ name: string; run: () => void }> = [
    {
        name: "valid configuration initializes reCAPTCHA Enterprise with auto refresh",
        run: () => {
            const adapter = new FakeAppCheckAdapter();
            const bootstrap = new FirebaseAppCheckBootstrap(adapter);
            const readiness = bootstrap.initialize(
                fakeApp,
                validEnvironment,
                productionRuntime
            );

            equal(readiness.status, "ready");
            equal(readiness.provider, "recaptcha_enterprise");
            equal(adapter.calls, 1);
            equal(adapter.autoRefreshValues[0], true);
            equal(bootstrap.getAppCheck(), fakeAppCheck);
        }
    },
    {
        name: "missing site key fails closed for trusted client without breaking bootstrap",
        run: () => {
            const adapter = new FakeAppCheckAdapter();
            const bootstrap = new FirebaseAppCheckBootstrap(adapter);
            const readiness = bootstrap.initialize(
                fakeApp,
                {},
                productionRuntime
            );
            const functionsAdapter = new FakeFunctionsAdapter();
            const factory = new TrustedFunctionsClientFactory(functionsAdapter);

            equal(readiness.status, "not_configured");
            equal(adapter.calls, 0);
            assertThrowsCode(
                () => factory.create(fakeApp, readiness),
                "APP_CHECK_NOT_CONFIGURED"
            );
            equal(functionsAdapter.createCalls, 0);
        }
    },
    {
        name: "provider initialization failure blocks trusted client",
        run: () => {
            const adapter = new FakeAppCheckAdapter();
            adapter.shouldFail = true;
            const bootstrap = new FirebaseAppCheckBootstrap(adapter);
            const readiness = bootstrap.initialize(
                fakeApp,
                validEnvironment,
                productionRuntime
            );
            const functionsAdapter = new FakeFunctionsAdapter();

            equal(readiness.status, "failed");
            assertThrowsCode(
                () => new TrustedFunctionsClientFactory(functionsAdapter)
                    .create(fakeApp, readiness),
                "APP_CHECK_INITIALIZATION_FAILED"
            );
            equal(functionsAdapter.createCalls, 0);
        }
    },
    {
        name: "duplicate initialization and client creation are idempotent",
        run: () => {
            const adapter = new FakeAppCheckAdapter();
            const bootstrap = new FirebaseAppCheckBootstrap(adapter);
            const first = bootstrap.initialize(
                fakeApp,
                validEnvironment,
                productionRuntime
            );
            const second = bootstrap.initialize(
                fakeApp,
                {},
                productionRuntime
            );
            const functionsAdapter = new FakeFunctionsAdapter();
            const factory = new TrustedFunctionsClientFactory(functionsAdapter);

            equal(first, second);
            equal(adapter.calls, 1);
            equal(factory.create(fakeApp, first), fakeFunctions);
            equal(factory.create(fakeApp, first), fakeFunctions);
            equal(functionsAdapter.createCalls, 1);
        }
    },
    {
        name: "trusted Functions client is blocked before App Check readiness",
        run: () => {
            const adapter = new FakeFunctionsAdapter();
            const factory = new TrustedFunctionsClientFactory(adapter);

            assertThrowsCode(
                () => factory.create(fakeApp, {
                    status: "uninitialized",
                    provider: "recaptcha_enterprise",
                    debugMode: "disabled"
                }),
                "APP_CHECK_NOT_READY"
            );
            equal(adapter.createCalls, 0);
        }
    },
    {
        name: "production build policy denies App Check debug mode",
        run: () => {
            const adapter = new FakeAppCheckAdapter();
            const bootstrap = new FirebaseAppCheckBootstrap(adapter);
            const readiness = bootstrap.initialize(
                fakeApp,
                {
                    ...validEnvironment,
                    VITE_FIREBASE_APPCHECK_DEBUG_ENABLED: "true"
                },
                productionRuntime
            );

            equal(readiness.status, "failed");
            if (readiness.status !== "failed") {
                throw new Error("Expected failed readiness.");
            }
            equal(readiness.failureCode, "APP_CHECK_DEBUG_MODE_DENIED");
            equal(adapter.calls, 0);
        }
    },
    {
        name: "local debug mode requires explicit development opt-in",
        run: () => {
            const adapter = new FakeAppCheckAdapter();
            const bootstrap = new FirebaseAppCheckBootstrap(adapter);
            const readiness = bootstrap.initialize(
                fakeApp,
                {
                    ...validEnvironment,
                    VITE_FIREBASE_APPCHECK_DEBUG_ENABLED: "true"
                },
                developmentRuntime
            );

            equal(readiness.status, "ready");
            if (readiness.status !== "ready") {
                throw new Error("Expected ready state.");
            }
            equal(readiness.debugMode, "local");
            equal(adapter.calls, 1);
        }
    },
    {
        name: "Functions emulator connection is development-only",
        run: () => {
            const adapter = new FakeFunctionsAdapter();
            const factory = new TrustedFunctionsClientFactory(adapter);
            const ready = {
                status: "ready",
                provider: "recaptcha_enterprise",
                debugMode: "disabled"
            } as const;

            assertThrowsCode(
                () => factory.create(fakeApp, ready, {
                    development: false,
                    emulator: { host: "127.0.0.1", port: 5002 }
                }),
                "FUNCTIONS_EMULATOR_NOT_ALLOWED"
            );
            equal(adapter.createCalls, 0);
            equal(adapter.emulatorCalls, 0);
        }
    },
    {
        name: "browser foundation contains no operational callable invocation",
        run: () => {
            const bootstrapSource = readFileSync(
                "src/modules/firebase/app-check/FirebaseAppCheckBootstrap.ts",
                "utf8"
            );
            const factorySource = readFileSync(
                "src/modules/firebase/functions/TrustedFunctionsClientFactory.ts",
                "utf8"
            );

            truthy(!bootstrapSource.includes("console."));
            truthy(!factorySource.includes("httpsCallable"));
            truthy(!factorySource.includes("submitCommercialCommand"));
            truthy(!factorySource.includes("getCommercialCommandReceipt"));
            truthy(!factorySource.includes("console."));
        }
    },
    {
        name: "Firebase App Check initializes after App and before Auth client exposure",
        run: () => {
            const authClientSource = readFileSync(
                "src/modules/auth/firebase/FirebaseAuthClient.ts",
                "utf8"
            );
            const appIndex = authClientSource.indexOf("initializeApp(");
            const appCheckIndex = authClientSource.indexOf(
                "initializeBrowserFirebaseAppCheck("
            );
            const authIndex = authClientSource.indexOf("getAuth(");

            truthy(appIndex >= 0);
            truthy(appCheckIndex > appIndex);
            truthy(authIndex > appCheckIndex);
        }
    },
    {
        name: "readiness state persists no token or provider error payload",
        run: () => {
            const readiness = new FirebaseAppCheckBootstrap(
                new FakeAppCheckAdapter()
            ).initialize(fakeApp, validEnvironment, productionRuntime);
            const serialized = JSON.stringify(readiness).toLowerCase();

            truthy(!serialized.includes("token"));
            truthy(!serialized.includes("site-key"));
            truthy(!serialized.includes("error"));
        }
    }
];

let passed = 0;

for (const check of checks) {
    check.run();
    passed += 1;
    console.log(`PASS ${check.name}`);
}

console.log(`V1-SYNC-007IC browser App Check smoke: ${passed}/${checks.length} PASS`);

function equal(actual: unknown, expected: unknown): void {
    if (!Object.is(actual, expected)) {
        throw new Error(
            `Expected ${String(expected)}, received ${String(actual)}.`
        );
    }
}

function truthy(value: unknown): void {
    if (!value) {
        throw new Error("Expected value to be truthy.");
    }
}

function assertThrowsCode(run: () => unknown, expectedCode: string): void {
    try {
        run();
    } catch (error) {
        if (
            error instanceof TrustedFunctionsClientUnavailableError
            && error.code === expectedCode
        ) {
            return;
        }

        throw error;
    }

    throw new Error(`Expected error code ${expectedCode}.`);
}
