# App Check Readiness Analysis

## Current Browser State

- Root dependency: Firebase Web SDK `12.15.0`.
- App Check modules are available transitively through the Firebase package.
- Explicit `firebase/app-check` import: absent.
- `initializeAppCheck()`: absent.
- Provider: absent.
- Token auto-refresh configuration: absent.
- App Check browser environment field: absent.
- TEST Firebase Console App Check registration: not proven by repository
  evidence.
- Debug-token flow: not documented or configured.

The browser initializes Firebase App and Auth only. It does not initialize App
Check before any future Functions client.

## Current Functions State

The two exported callable functions use `enforceAppCheck: true` and also verify
authentication and account membership. Runtime operational command handlers
remain unregistered.

With the current browser, a deployed enforced callable is expected to reject a
request because no App Check token is initialized. Console configuration must
not be assumed from code.

## Recommended TEST Contract

- Provider: reCAPTCHA Enterprise for the TEST web app.
- Initialization: immediately after Firebase App initialization and before
  creating or calling a Functions client.
- Token refresh: enabled.
- Site key: dedicated public TEST configuration value; never a secret and never
  logged with Firebase configuration.
- Origins: only approved TEST Hosting and explicitly required preview origins.
- Enforcement: retain `enforceAppCheck: true`.
- Missing or invalid assertion: deny before business validation.
- Logging: result category and correlation ID only; never token content.
- Rotation/recovery: rotate provider configuration in Console, redeploy the
  browser configuration if necessary, and keep active commercial mode disabled
  until a valid request is proven again.

App Check supplements but never replaces Firebase Auth, account membership,
logical account validation, lifecycle checks, or trusted business validation.

## Emulator and Debug Policy

- Use Functions/RTDB emulators for automated tests.
- A debug token may be used only in an explicit local development profile.
- Never hardcode, commit, print, persist in application storage, or enable a
  debug token in deployed TEST.
- Emulator tests may inject a verified test context; deployed TEST must prove a
  real provider token.
- App Check enforcement bypasses must never be part of the production build.

## Required Proof Before Functions Deployment

1. TEST web app appears in Firebase App Check Console.
2. reCAPTCHA Enterprise provider is enabled and approved origins are correct.
3. Browser initializes App Check before Functions.
4. Valid authenticated TEST request with membership succeeds.
5. Missing App Check request is denied.
6. Invalid App Check request is denied.
7. Debug/emulator behavior is isolated from deployed TEST.
8. Tokens are not logged or stored.

Browser App Check integration should be implemented and deployed to TEST with
trusted commercial mode still disabled before operational Functions are made
available to browser users.

## Node 22 Compatibility Gate

Functions declares Node `22` in both `functions/package.json` and
`firebase.functions.test.json`. The audited workstation runs Node `24.18.0`;
there is no CI workflow or checked-in Node version manager file.

Recommended proof is a CI job pinned to current Node 22 LTS that runs:

```text
corepack enable
pnpm install --frozen-lockfile
pnpm --dir functions run build
pnpm --dir functions test
```

The lockfile is compatible with the installed pnpm workflow. No direct native
Functions dependency or node-gyp/prebuild marker was found, so divergence is
expected to be low, but Node 22 execution evidence is still mandatory.
