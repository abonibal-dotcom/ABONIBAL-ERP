import {
    initializeAppCheck,
    ReCaptchaEnterpriseProvider,
    type AppCheck
} from "firebase/app-check";
import type { FirebaseApp } from "firebase/app";

export const FIREBASE_APP_CHECK_PROVIDER = "recaptcha_enterprise" as const;

export type FirebaseAppCheckFailureCode =
    | "APP_CHECK_INITIALIZATION_FAILED"
    | "APP_CHECK_DEBUG_MODE_DENIED";

export type FirebaseAppCheckReadiness =
    | {
        status: "uninitialized";
        provider: typeof FIREBASE_APP_CHECK_PROVIDER;
        debugMode: "disabled";
    }
    | {
        status: "ready";
        provider: typeof FIREBASE_APP_CHECK_PROVIDER;
        debugMode: "disabled" | "local";
    }
    | {
        status: "not_configured";
        provider: typeof FIREBASE_APP_CHECK_PROVIDER;
        debugMode: "disabled";
        failureCode: "APP_CHECK_NOT_CONFIGURED";
    }
    | {
        status: "failed";
        provider: typeof FIREBASE_APP_CHECK_PROVIDER;
        debugMode: "disabled";
        failureCode: FirebaseAppCheckFailureCode;
    };

export interface FirebaseAppCheckEnvironment {
    VITE_FIREBASE_APPCHECK_RECAPTCHA_ENTERPRISE_SITE_KEY?: string;
    VITE_FIREBASE_APPCHECK_DEBUG_ENABLED?: string;
}

export interface FirebaseAppCheckRuntime {
    development: boolean;
    production: boolean;
}

export interface FirebaseAppCheckSdkAdapter {
    initialize(
        app: FirebaseApp,
        siteKey: string,
        isTokenAutoRefreshEnabled: true
    ): AppCheck;
}

const initialReadiness: FirebaseAppCheckReadiness = {
    status: "uninitialized",
    provider: FIREBASE_APP_CHECK_PROVIDER,
    debugMode: "disabled"
};

const firebaseAppCheckSdkAdapter: FirebaseAppCheckSdkAdapter = {
    initialize(app, siteKey, isTokenAutoRefreshEnabled) {
        return initializeAppCheck(app, {
            provider: new ReCaptchaEnterpriseProvider(siteKey),
            isTokenAutoRefreshEnabled
        });
    }
};

export class FirebaseAppCheckBootstrap {
    private readonly adapter: FirebaseAppCheckSdkAdapter;
    private readiness: FirebaseAppCheckReadiness = initialReadiness;
    private appCheck: AppCheck | null = null;

    public constructor(
        adapter: FirebaseAppCheckSdkAdapter = firebaseAppCheckSdkAdapter
    ) {
        this.adapter = adapter;
    }

    public initialize(
        app: FirebaseApp,
        environment: FirebaseAppCheckEnvironment,
        runtime: FirebaseAppCheckRuntime
    ): FirebaseAppCheckReadiness {
        if (this.readiness.status !== "uninitialized") {
            return this.readiness;
        }

        const siteKey = normalize(
            environment.VITE_FIREBASE_APPCHECK_RECAPTCHA_ENTERPRISE_SITE_KEY
        );

        if (!siteKey) {
            this.readiness = {
                status: "not_configured",
                provider: FIREBASE_APP_CHECK_PROVIDER,
                debugMode: "disabled",
                failureCode: "APP_CHECK_NOT_CONFIGURED"
            };
            return this.readiness;
        }

        const debugRequested =
            normalize(environment.VITE_FIREBASE_APPCHECK_DEBUG_ENABLED) === "true";

        if (debugRequested && (!runtime.development || runtime.production)) {
            this.readiness = {
                status: "failed",
                provider: FIREBASE_APP_CHECK_PROVIDER,
                debugMode: "disabled",
                failureCode: "APP_CHECK_DEBUG_MODE_DENIED"
            };
            return this.readiness;
        }

        if (debugRequested) {
            enableLocalAppCheckDebugMode();
        }

        try {
            this.appCheck = this.adapter.initialize(app, siteKey, true);
            this.readiness = {
                status: "ready",
                provider: FIREBASE_APP_CHECK_PROVIDER,
                debugMode: debugRequested ? "local" : "disabled"
            };
        } catch {
            this.readiness = {
                status: "failed",
                provider: FIREBASE_APP_CHECK_PROVIDER,
                debugMode: "disabled",
                failureCode: "APP_CHECK_INITIALIZATION_FAILED"
            };
        }

        return this.readiness;
    }

    public getReadiness(): FirebaseAppCheckReadiness {
        return this.readiness;
    }

    public getAppCheck(): AppCheck | null {
        return this.appCheck;
    }
}

const browserFirebaseAppCheckBootstrap = new FirebaseAppCheckBootstrap();

export function initializeBrowserFirebaseAppCheck(
    app: FirebaseApp,
    environment: FirebaseAppCheckEnvironment =
        import.meta.env as unknown as FirebaseAppCheckEnvironment,
    runtime: FirebaseAppCheckRuntime = {
        development: import.meta.env.DEV,
        production: import.meta.env.PROD
    }
): FirebaseAppCheckReadiness {
    return browserFirebaseAppCheckBootstrap.initialize(app, environment, runtime);
}

export function getBrowserFirebaseAppCheckReadiness(): FirebaseAppCheckReadiness {
    return browserFirebaseAppCheckBootstrap.getReadiness();
}

function normalize(value: string | undefined): string | undefined {
    const normalized = value?.trim();

    return normalized ? normalized : undefined;
}

function enableLocalAppCheckDebugMode(): void {
    const debugGlobal = globalThis as typeof globalThis & {
        FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean;
    };

    debugGlobal.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}
