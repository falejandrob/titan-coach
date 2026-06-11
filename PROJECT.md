# Project: Titan Coach v2.0 Refinement, Testing & Optimization

## Architecture
- **Data Flow**: Component -> TanStack Query Hook (User / Activity queries) -> Repository (userRepository / activityRepository) -> Firebase Firestore / Google Fit.
- **Global Synchronous State**: Zustand (`useUserStore.js`) for UI/UX-specific global state.
- **Asynchronous/Server State**: TanStack Query (`@tanstack/react-query`) for Firestore/backend synchronizations.
- **UI Design System**: Tailwind CSS v4 + Framer Motion. Pure black background (`#000000`) and `<BentoCard>` layout (glassmorphism/OLED styling, border-white/10).

## Code Layout
- UI Components: `/src/components/ui/` (`BentoCard.jsx`, `Button.jsx`, `RestTimer.jsx`, `WorkoutCalendar.jsx`)
- Feature Pages: `/src/features/` (`auth/LoginPage.jsx`, `onboarding/OnboardingForm.jsx`, `workout/workoutHelpers.js`)
- Pages: `/src/pages/` (`DashboardPage.jsx`, `ProfilePage.jsx`)
- Firestore Repositories: `/src/services/firestore/` (`userRepository.js`, `activityRepository.js`)
- Store & Hooks: `/src/store/` (`useUserStore.js`, `queries/userQueries.js`, `queries/activityQueries.js`)

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|-------------|--------|
| 1 | Codebase Exploration & Audit | Explore codebase for direct Firestore calls, ESLint warnings, Framer Motion animations, missing tests, and unhandled promises. | None | DONE |
| 2 | Code Refactoring & Compliance | Resolve all direct Firestore calls in pages, split Zustand/React Query state, fix unhandled promises and ESLint warnings. | 1 | DONE |
| 3 | Testing Expansion (Unit/Component) | Build Vitest coverage for helpers, components (`WorkoutCalendar`, `BentoCard`, `OnboardingForm`), Zustand store, and TanStack hooks. | 2 | DONE |
| 4 | UI & Animation Polish | Optimize Framer Motion transitions, responsive layouts, OLED styling, and safe-area adjustments (`pb-safe`). | 2 | DONE |
| 5 | E2E Testing (Dual Track) | Establish requirement-driven E2E tests covering features, boundary cases, pairwise interactions, and workloads. | 3 | DONE |
| 6 | Forensic Audit & Final Sign-off | Run Forensic Auditor and Challenger tests to verify implementation integrity and test success. | 4, 5 | DONE |

## Interface Contracts
### UI ↔ Queries/Hooks
- `useUserProfile()` -> Custom Hook for retrieving user data.
- `useUpdateUserProfile()` -> Custom Hook for updating user data.
- `useUserStore()` -> Zustand hooks for synchronous state (e.g. current UI state, onboarding step, hydration).

### Queries ↔ Repositories
- `userRepository.getUserProfile(uid)` -> Promise resolving to user profile document.
- `userRepository.updateUserProfile(uid, data)` -> Promise resolving when profile is updated.
- `activityRepository.getUserActivities(uid)` -> Promise resolving to activities log list.
