# authApp — React Native Architecture

A clean, scalable React Native template built with TypeScript and React Navigation, designed around **feature-based modularity**, **clear public boundaries**, and **intentional simplicity**.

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

---

## Thought Process Behind This Design

- **Simplicity first, scale intentionally (YAGNI):** Start with the cleanest, most readable implementation and defer optimizations (like `useMemo`) or heavy state libraries until there is a measured need.
- **Separate public interface from implementation:** Design module boundaries early so refactoring internals later is cheap.
- **Understand the "why" over copy-pasting:** Every pattern—from `SafeAreaProvider` placement to React Navigation's stack unmounting behavior—was chosen by verifying how it behaves at runtime rather than blindly copying boilerplate.

---

## System Design & Architecture Approach

### 1. Vertical Slice Architecture (Package by Feature)
- **What:** Code is organized by domain feature (`src/features/auth/`, `src/features/home/`) rather than by technical layer (`screens/`, `contexts/`, `hooks/`).
- **Why:** Achieves **high cohesion and low coupling**. Everything needed to understand or modify a feature lives in one place, making the codebase easy to navigate and scale as new features are added.

### 2. Public API Boundaries & Encapsulation (Barrel `index.ts` Files)
- **What:** Each feature (and its `state-management/` folder) exposes a curated `index.ts` barrel file. External consumers import from `@features/auth` rather than reaching into internal files.
- **Why:** Acts as a **Facade** and enforces **information hiding / dependency inversion**. Internal state management (currently Context + `useReducer`) can be swapped for Zustand or Redux later without changing a single import outside the feature.

### 3. Module Boundaries (Import Discipline)
- **What:**
  - **Inside a feature:** Use relative imports (`../`).
  - **Across features:** Use path aliases (`@features/auth`, configured in `tsconfig.json` and `babel.config.js`).
- **Why:** Keeps feature internals self-contained, prevents circular dependencies, and makes cross-feature dependencies explicit.

### 4. Single Source of Truth & Unidirectional Data Flow
- **What:** Authentication state is centralized in a single `AuthContext` / `AuthProvider` powered by `useReducer`, and exposed cleanly via a `useAuth` hook.
- **Why:** Prevents conflicting auth states across the app and ensures predictable state transitions as more auth fields (e.g., `refreshToken`, `isLoading`) are added.

### 5. Declarative, State-Driven Navigation
- **What:** `RootNavigator.tsx` conditionally renders screen groups based on auth state (`isSignedIn` vs `!isSignedIn`).
- **Why:** Navigation becomes a pure function of application state rather than imperative `navigate()` / `reset()` calls scattered across screens, automatically handling screen mounting/unmounting on sign-in and sign-out.

### 6. Consistent Naming Conventions
- **What:**
  - `PascalCase` for React components, screens, and navigators (`SignInScreen.tsx`, `HomeScreen.tsx`, `RootNavigator.tsx`).
  - Dot-separated feature prefixes for internals (`auth.types.ts`, `auth.provider.tsx`).
- **Why:** Visually distinguishes UI components from logic/types and clusters related files together alphabetically in the IDE.
