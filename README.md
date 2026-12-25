# authApp — React Native Architecture

A clean, scalable React Native template built with TypeScript and React Navigation, designed around **feature-based modularity**, **clear public boundaries**, and **intentional simplicity**.

It is a learning project: built in iterations to refresh React Native concepts and practise system design. The backend is [FreeAPI](https://freeapi.app/docs), a public practice API that this project does not control.

---

## Installation & Running the App

### 1. Install Dependencies

```sh
npm install
```

### 2. Run on Android

```sh
npm run android
```

### 3. Run on iOS (macOS only)

Install iOS native dependencies first, then run the app:

```sh
npx pod-install
# or: cd ios && pod install && cd ..

npm run ios
```

### 4. Checks

```sh
npm test           # Jest
npm run lint       # ESLint, including the import boundary rules
npm run typecheck  # TypeScript
```

The same three checks run in CI on every push to `main` and on pull requests (`.github/workflows/ci.yml`).

---

## Thought Process Behind This Design

- **Simplicity first, scale intentionally (YAGNI):** Start with the cleanest, most readable implementation and defer optimizations (like `useMemo`) or heavy state libraries until there is a measured need.
- **Separate public interface from implementation:** Design module boundaries early so refactoring internals later is cheap.
- **Understand the "why" over copy-pasting:** Patterns are chosen by verifying how they behave at runtime rather than copying boilerplate. For example, cookie handling was checked on a simulator and against React Native's native networking source before relying on it.
- **Design the failure paths, not only the happy path:** For each flow, decide what happens offline, on a slow network, and when a dependency throws. Most auth bugs live in those branches.

---

## System Design & Architecture Approach

### 1. Vertical Slice Architecture (Package by Feature)
- **What:** Code is organized by domain feature (`src/features/auth/`, `src/features/home/`) rather than by technical layer (`screens/`, `contexts/`, `hooks/`).
- **Why:** Achieves **high cohesion and low coupling**. Everything needed to understand or modify a feature lives in one place, making the codebase easy to navigate and scale as new features are added.

### 2. Layers and Dependency Direction
- **What:** Shared infrastructure sits below features. Lowest first:
  - `src/config/` — environment-dependent values (API base URL, timeouts).
  - `src/services/` — device capabilities (keychain token storage).
  - `src/api/` — HTTP clients, typed errors, token refresh.
  - `src/query/` — the app's one TanStack Query cache and its retry policy.
  - `src/features/` — domain features, built on the layers above.
  - `src/navigation/` — composes feature screens into the app.
  - `src/ui/` — shared components and design tokens. Depends on none of the others.
- **Rule:** A layer may import from layers below it, never from layers above. Features import from shared layers; shared layers never import from features.
- **Why:** The API layer must sign the user out when a session is rejected, but it must not know the auth feature exists. It exposes `setUnauthorizedHandler(callback)` and the auth provider registers a callback. This is **dependency inversion**: the lower layer defines the hook, the higher layer plugs into it. The same idea keeps `refreshToken.ts` free of an import cycle, since it receives the `sendRequest` function as an argument instead of importing the client.

### 3. Public API Boundaries & Encapsulation (Barrel `index.ts` Files)
- **What:** Each feature and shared layer exposes a curated `index.ts`. External consumers import from `@features/auth`, `@api`, `@services` rather than reaching into internal files.
- **Why:** Acts as a **Facade** and enforces **information hiding**. Internals can change without touching imports outside the module.
- **Enforced, not just agreed:** `.eslintrc.js` uses `no-restricted-imports` so that a deep import such as `@features/auth/screens/SignInScreen`, or a shared layer importing a feature, fails lint and therefore fails CI. A convention that tooling does not check erodes at the first deadline.
- Features must also use a shared layer through its alias (`@api`), not by a relative path into its files.
- **Known gap:** A relative import from one feature into another (`../../home/...`) is not caught yet.

### 4. Parallel Implementations
- **What:** Auth has more than one implementation of three independent concerns. See [Comparing the implementations](#comparing-the-implementations).
- **Why:** This is a revision project, so alternatives live side by side for comparison. A barrel `index.ts` picks the active one, so switching is a one-line change. A production codebase would keep only the one in use.

### 5. Module Boundaries (Import Discipline)
- **What:**
  - **Inside a feature:** Use relative imports (`../`).
  - **Across features and layers:** Use path aliases (`@features/auth`, `@api`, `@services`, configured in `tsconfig.json` and `babel.config.js`).
- **Why:** Keeps feature internals self-contained, prevents circular dependencies, and makes cross-feature dependencies explicit.

### 6. Single Source of Truth & Unidirectional Data Flow
- **What:** Authentication state is centralized in a single `AuthProvider` provided by the active auth store, and exposed via a `useAuth` hook. The state is one status: `loading | signedIn | signedOut`. Tokens themselves are stored only in the keychain.
- **Why:** Prevents conflicting auth states across the app and keeps state transitions predictable. A single status makes impossible combinations (for example "loading" with a token) unrepresentable, and the UI holds no copy of the token that could go stale after a refresh.

### 7. Declarative, State-Driven Navigation
- **What:** `RootNavigator.tsx` conditionally renders screen groups based on auth state (`useIsSignedIn` vs `useIsSignedOut`).
- **Why:** Navigation becomes a pure function of application state rather than imperative `navigate()` / `reset()` calls scattered across screens, automatically handling screen mounting/unmounting on sign-in and sign-out.

### 8. Shared UI and Design Tokens
- **What:** `src/ui/` holds `theme` (colors, spacing, font sizes) and the shared `Button` and `TextField`. Screens use these instead of raw React Native primitives and hex codes.
- **Why:** A visual change is made once. Behaviour every input needs (accessibility label, error message, invalid state) lives in one component instead of being repeated per screen.

### 9. Consistent Naming Conventions
- **What:**
  - `PascalCase` for React components, screens, and navigators (`SignInScreen.tsx`, `HomeScreen.tsx`, `RootNavigator.tsx`).
  - Dot-separated feature prefixes for internals (`auth.types.ts`, `auth.schema.ts`, `auth.form.ts`).
- **Why:** Visually distinguishes UI components from logic/types and clusters related files together alphabetically in the IDE.

---

## Authentication & Session Design

### Token storage
- Tokens are stored in the device keychain (`react-native-keychain`), not AsyncStorage, because the keychain is encrypted storage.
- Requests send `credentials: 'omit'`. The backend also sets auth cookies and prefers them over the `Authorization` header, and React Native keeps a native cookie jar. Omitting credentials keeps the keychain as the only token store and the header as the only transport.

### App startup (optimistic restore)
- If tokens exist, the user is signed in immediately and the session is validated in the background. Startup never waits on the network.
- Only an explicit `401` from the server ends the session. Offline, timeout and `5xx` errors leave the user signed in.
- Every startup path ends in a dispatch, including a failed keychain read, so the app cannot stay on the splash screen.
- **Trade-off:** a user with a revoked session briefly sees the app before being signed out. Every API call is still authorized by the server.

### Token refresh
- A `401` on an authenticated request triggers one refresh and one retry.
- A session check that finishes after the user has signed out or in again is ignored, so a late answer about an old session cannot clear a new one.
- **Single-flight:** concurrent `401`s share one refresh promise. This is required, not just an optimization, because the backend's refresh tokens are single-use.
- The refresh result has three distinct outcomes:
  - new token — retry the request;
  - `null` — the server rejected the session (`401`): clear tokens and sign out;
  - thrown error — network failure, timeout, `429` or `5xx`: keep tokens, fail this attempt.
- **Why:** one return value must not stand for two outcomes that need different handling. Treating "could not reach the server" as "signed out" logs users out on a flaky connection.

### Error model
The API layer throws one of three typed errors, so callers branch on type instead of inspecting messages:
- `ApiError` — the server answered with a non-success status. Carries `status` and, for `422`, `fieldErrors`.
- `NetworkError` — no response arrived (offline, DNS, dropped connection).
- `TimeoutError` — no response within the time limit.

Only `ApiError` with status `401` says anything about the session. The other two are transient and never sign the user out.

### Forms and validation
- Forms use `react-hook-form` with `zod` schemas; form types are inferred from the schemas.
- Client rules mirror the backend's (for example, lowercase usernames) so users learn about problems before submitting.
- Password policy is enforced at sign-up only. Sign-in requires just a non-empty password, so existing accounts are never locked out by a client-side rule.
- A `422` response carries per-field messages. `ApiError.fieldErrors` exposes them and `applyServerFieldErrors` shows each one under its input.

### Backend constraints (FreeAPI)
These come from the backend and cannot be fixed in the client:
- Any failure inside the refresh endpoint, including a server-side error, is returned as `401`, so it is indistinguishable from a rejected session.
- Refresh tokens are single-use. If the server rotates the token and the response is lost, the next refresh signs the user out.
- One refresh token is stored per account, so signing in on a second device ends the first device's session at its next refresh.
- Register trims the password but login does not. The sign-up form rejects passwords with leading or trailing spaces to avoid creating an account that cannot sign in.
- Login distinguishes "user does not exist" (`404`) from "wrong password" (`401`).
- The database is reset on a schedule, so accounts can disappear.

---

## Comparing the implementations

The app runs one implementation per row. The others are kept, type-checked and tested.

| Concern | Active | Also implemented | Switch in |
|---|---|---|---|
| Client state (signed in or not) | Context + `useReducer` | Zustand, Redux Toolkit | `features/auth/state-management/index.ts` |
| HTTP client | `fetch` | Axios | `api/index.ts` |
| Server state (calling the API from screens) | Hand-written hooks | TanStack Query | `features/auth/server-state/index.ts` |

The three choices are independent: any combination works, because each sits behind its own contract (`AuthStore`, `ApiClient`, `AuthServerState`). The contracts name nothing library-specific: `ApiClient` takes a method and a plain object body, not fetch's `RequestInit`. Session rules live once in `auth.session.ts` and token refresh once in `api/refreshToken.ts`, so the variants differ only in the library's way of doing the work.

### Client state
| | Context + `useReducer` | Zustand | Redux Toolkit |
|---|---|---|---|
| Where state lives | Inside a provider component | Module-level store | One store object (created by the auth provider until a second slice exists) |
| Provider required | Yes | No (here only for startup work) | Yes |
| Async work | Functions in the provider | Actions in the store | `createAsyncThunk` for restore and sign-out; a hand-written thunk for sign-in |
| Re-renders | Every consumer, on any value change | Only when the selected slice changes | Only when the selected value changes |
| Testing | Fresh per render | Needs an explicit reset | Fresh store per provider |

**Why sign-in is not a `createAsyncThunk`:** it copies its argument into every action it dispatches, which would expose the tokens to DevTools, logging middleware and crash reporters. Sign-in stores the tokens first and then dispatches an action that carries nothing. A test asserts no dispatched action contains a token.

**Takeaway for auth:** one status field does not justify Redux; its slice, thunks and typed hooks are mostly ceremony here. It pays off with many interrelated slices, middleware and devtools needs. Context is enough while the value rarely changes. Zustand is the lightest step up when re-renders start to matter.

### HTTP client
| | `fetch` | Axios |
|---|---|---|
| Token and 401 retry | Explicit code around each request | Request and response interceptors |
| Timeout | `AbortController` and a timer | `timeout` option |
| Error statuses | Check `response.ok` | Rejects by default |
| Cookies off | `credentials: 'omit'` | `withCredentials: false` |
| Cost | No dependency | One dependency |

**Takeaway:** both pass the same contract tests. Interceptors separate the cross-cutting work neatly, but add a hidden control path: the retry re-enters the interceptors, and the refresh call needs a second instance to avoid recursion.

### Server state
| | Hand-written | TanStack Query |
|---|---|---|
| Loading and error state | `useState` in each hook | Returned by the library |
| Cache | None; each screen fetches | Shared by query key |
| Retry | None | Configured: never for 4xx |
| Sign-out | Nothing to clear | Cache must be cleared |
| Shared setup | None | One `QueryProvider` in `src/query/`, used by every feature |

**Takeaway:** for two mutations and one query the difference is small. Caching, deduplication and pagination are where TanStack Query matters, which is the next feature.

---

## Testing

- Unit tests cover token storage, token refresh, validation schemas and the form error helper.
- **Contract tests** run one suite against every implementation: both HTTP clients, all three auth stores (restore, sign-in, sign-out, rejected session) and both sets of server-state hooks.
- `jest.setup.js` provides JS stand-ins for native modules (`react-native-bootsplash`, `react-native-keychain`), which do not exist in Jest's Node environment.
- Not yet covered: screens.
