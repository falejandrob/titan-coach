# Test Ready (Milestone 5)

This document provides details on how to run the E2E integration test suite, along with the coverage summary and feature checklist.

## Running the Tests

To run all tests (including unit and integration/E2E tests):

```bash
npx vitest run
```

To run only the E2E test suite:

```bash
npx vitest run src/tests/e2e/e2e.test.jsx
```

## Coverage Summary

- **Total Test Cases:** 71 E2E tests + 41 existing unit/integration tests = 112 tests total.
- **Passing Rate:** 100%
- **Feature Coverage Tiers:**
  - **Tier 1 (Feature Coverage):** 30 tests (5 per core feature, verifying happy path)
  - **Tier 2 (Boundary & Corner Cases):** 30 tests (5 per core feature, verifying validations and error limits)
  - **Tier 3 (Cross-Feature Combinations):** 6 tests (verifying interactions between onboarding, dashboard, profile, and nutrition)
  - **Tier 4 (Real-World Application Scenarios):** 5 tests (verifying complete user workflows and sessions)

## Feature Checklist

- [x] **Authentication & Route Protection** (unauthenticated redirect, login, session expiry, layout padding checks)
- [x] **Onboarding Flow** (multistep inputs, step validations, navigation back/continue, plan generation)
- [x] **Dashboard & Workout History** (loading split workouts, completing sets, adding/deleting exercises, history saving)
- [x] **Nutrition & Gemini AI Logging** (manual logging, searching preset database, AI scan simulation, delete logs, macro balance calculations)
- [x] **Profile & Settings** (profile display, physical data editing, target macro recalculations, reset plan, reset onboarding modal)
- [x] **Planned Calendar & Workout System** (calendar rendering, starting training program, selecting days, launching scheduled workouts, progressive overload load progression tracking)
