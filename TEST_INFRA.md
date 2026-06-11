# Test Infrastructure (Milestone 5)

Titan Coach implements a comprehensive E2E Integration Testing Track to ensure routing, onboarding, workout tracking, nutrition logging, profile settings, and calendar scheduling function flawlessly.

## Test Design & Architecture

We use **Vitest** + **React Testing Library** + **JSDOM** to run fast, deterministic, full-app integration tests.

### 4-Tier Test Suite

The E2E test suite (`src/tests/e2e/e2e.test.jsx`) is divided into 4 tiers to cover different levels of system interactions:

1. **Tier 1 - Feature Coverage (30 tests):** Verifies the happy path for the 6 core features:
   - Authentication & Route Protection
   - Onboarding Flow
   - Dashboard & Workout History
   - Nutrition & Gemini AI Logging
   - Profile & Settings
   - Planned Calendar & Workout System
2. **Tier 2 - Boundary & Corner Cases (30 tests):** Checks validation limits, empty states, bad inputs, and error states.
3. **Tier 3 - Cross-Feature Combinations (6 tests):** Validates the interaction between features (e.g., how completing onboarding updates the dashboard, or how profile changes impact nutrition goals).
4. **Tier 4 - Real-World Application Scenarios (5 tests):** Simulated multi-step workflows representing actual user journeys.

### Mocks and Isolation

- **Firebase SDK and Repositories:** Mocked at the module level (`userRepository`, `activityRepository`, `nutritionRepository`) backed by a clean, in-memory mock database that tracks state changes within each test.
- **Authentication Context:** Fully mocked using a custom hook context wrapper to simulate login, logout, and token expiration dynamically.
- **Gemini AI API:** Simulated at the frontend component layer to autocomplete nutritional parameters from meal pictures.
- **UI Components:** Recharts and Framer Motion are mocked/stubbed to prevent JSDOM rendering issues.
