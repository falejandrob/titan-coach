# Project: Titan Coach v2.0 - Firebase, Weight History, Nutrition Diary, & OpenFoodFacts API

## Architecture
- **Data Flow**: Component -> TanStack Query Hook (User / Activity queries) -> Repository (userRepository / activityRepository) -> Firebase Firestore / Google Fit.
- **Global Synchronous State**: Zustand (`useUserStore.js`) for UI/UX-specific global state.
- **Asynchronous/Server State**: TanStack Query (`@tanstack/react-query`) for Firestore/backend synchronizations.
- **UI Design System**: Tailwind CSS v4 + Framer Motion. Pure black background (`#000000`) and `<BentoCard>` layout (glassmorphism/OLED styling, border-white/10).

## Code Layout
- UI Components: `/src/components/ui/` (`BentoCard.jsx`, `Button.jsx`, `RestTimer.jsx`, `WorkoutCalendar.jsx`)
- Feature Pages: `/src/features/` (`auth/LoginPage.jsx`, `onboarding/OnboardingForm.jsx`, `workout/workoutHelpers.js`)
- Pages: `/src/pages/` (`DashboardPage.jsx`, `ProfilePage.jsx`, `ProgressPage.jsx`, `NutritionPage.jsx`)
- Firestore Repositories: `/src/services/firestore/` (`userRepository.js`, `activityRepository.js`, `nutritionRepository.js`)
- Store & Hooks: `/src/store/` (`useUserStore.js`, `queries/userQueries.js`, `queries/activityQueries.js`, `queries/nutritionQueries.js`)

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|-------------|--------|
| 1 | Exploration & Code Audit | Explore codebase, find weight history, nutrition adding/listing, and OpenFoodFacts search code. Verify existing Firebase rules, repositories, and hooks. | None | DONE |
| 2 | Weight History Fix | Implement Firebase and query hook fix to save weight progression and render it immediately in ProgressPage.jsx. | 1 | DONE |
| 3 | Nutrition Diary Food Editing | Add pencil icon to diary foods, open edit modal, and save updated quantities/macros to Firebase without duplicating entries. | 1 | IN_PROGRESS |
| 4 | OpenFoodFacts API v3 Upgrade | Migrate OpenFoodFacts API requests in NutritionPage.jsx to v3 or latest stable JSON API. | 1 | IN_PROGRESS |
| 5 | E2E Testing & Adversarial Hardening | Implement a 4-tier E2E test suite (Tiers 1-4) and White-Box Tier 5 Adversarial tests to verify implementation coverage and robustness. | 2, 3, 4 | PLANNED |
| 6 | Forensic Audit | Execute Forensic Auditor checks to ensure genuine code correctness and zero integrity violations. | 5 | PLANNED |

## Interface Contracts
### UI ↔ Queries/Hooks
- `useUserProfile()` -> Custom Hook for retrieving user data.
- `useUpdateUserProfile()` -> Custom Hook for updating user data.
- `useWeightHistory()` -> Custom Hook for weight history logs.
- `useAddWeightEntry()` -> Custom Hook to add new weight log.
- `useUpdateDiaryFood()` -> Custom Hook to edit a registered food entry.
- `useUserStore()` -> Zustand hooks for synchronous state.

### Queries ↔ Repositories
- `userRepository.getUserProfile(uid)` -> Promise resolving to user profile document.
- `activityRepository.addWeightEntry(uid, weight)` -> Promise resolving when weight is added.
- `activityRepository.getWeightHistory(uid)` -> Promise resolving to list of weight history logs.
- `nutritionRepository.updateDiaryFood(uid, foodId, updatedData)` -> Promise updating registered food entry.
