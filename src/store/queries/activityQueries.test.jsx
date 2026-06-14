import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  useWorkoutHistory,
  useSaveActiveWorkout,
  useCompleteWorkout,
  useSaveWeightHistory,
  useResetPlan,
  useResetOnboarding,
  ACTIVITY_QUERY_KEY,
  WORKOUT_HISTORY_QUERY_KEY,
  WEIGHT_HISTORY_QUERY_KEY
} from './activityQueries';
import { USER_QUERY_KEY } from './userQueries';

let mockCurrentUser = { uid: 'test-uid' };

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
  }),
}));

const mockGetWorkoutHistory = vi.fn();
const mockSaveActiveWorkout = vi.fn();
const mockCompleteWorkout = vi.fn();
const mockSaveWeightHistory = vi.fn();
const mockResetUserPlan = vi.fn();
const mockResetUserOnboarding = vi.fn();

vi.mock('../../services/firestore/activityRepository', () => ({
  activityRepository: {
    getWorkoutHistory: (...args) => mockGetWorkoutHistory(...args),
    saveActiveWorkout: (...args) => mockSaveActiveWorkout(...args),
    completeWorkout: (...args) => mockCompleteWorkout(...args),
    saveWeightHistory: (...args) => mockSaveWeightHistory(...args),
    resetUserPlan: (...args) => mockResetUserPlan(...args),
    resetUserOnboarding: (...args) => mockResetUserOnboarding(...args),
  },
}));

describe('activityQueries', () => {
  let queryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    mockCurrentUser = { uid: 'test-uid' };
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
  });

  const getWrapper = () => {
    return ({ children }) => (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };

  describe('useWorkoutHistory', () => {
    it('should call activityRepository.getWorkoutHistory(uid) when uid is defined', async () => {
      const mockHistory = [{ id: '1', name: 'Workout 1' }];
      mockGetWorkoutHistory.mockResolvedValue(mockHistory);

      const { result } = renderHook(() => useWorkoutHistory(), {
        wrapper: getWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockGetWorkoutHistory).toHaveBeenCalledWith('test-uid');
      expect(result.current.data).toEqual(mockHistory);
    });

    it('should be disabled when uid is undefined', async () => {
      mockCurrentUser = null;

      const { result } = renderHook(() => useWorkoutHistory(), {
        wrapper: getWrapper(),
      });

      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(result.current.isPending).toBe(true);
      expect(result.current.fetchStatus).toBe('idle');
      expect(mockGetWorkoutHistory).not.toHaveBeenCalled();
    });
  });

  describe('useSaveActiveWorkout', () => {
    it('should call activityRepository.saveActiveWorkout and invalidate query cache on success', async () => {
      const workout = { id: 'w1', name: 'Leg Day' };
      mockSaveActiveWorkout.mockResolvedValue(workout);

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useSaveActiveWorkout(), {
        wrapper: getWrapper(),
      });

      result.current.mutate(workout);

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockSaveActiveWorkout).toHaveBeenCalledWith('test-uid', workout);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [USER_QUERY_KEY, 'test-uid'],
      });
    });
  });

  describe('useCompleteWorkout', () => {
    it('should call activityRepository.completeWorkout and invalidate query cache on success', async () => {
      const workout = { id: 'w1', name: 'Chest Day' };
      const completedPayload = { ...workout, userId: 'test-uid', timestamp: '2026-06-11' };
      mockCompleteWorkout.mockResolvedValue(completedPayload);

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useCompleteWorkout(), {
        wrapper: getWrapper(),
      });

      result.current.mutate(workout);

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockCompleteWorkout).toHaveBeenCalledWith('test-uid', workout);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [USER_QUERY_KEY, 'test-uid'],
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [WORKOUT_HISTORY_QUERY_KEY, 'test-uid'],
      });
    });
  });

  describe('useSaveWeightHistory', () => {
    it('should call activityRepository.saveWeightHistory on success', async () => {
      const weightData = { weight: 75 };
      mockSaveWeightHistory.mockResolvedValue({ userId: 'test-uid', weight: 75 });

      const { result } = renderHook(() => useSaveWeightHistory(), {
        wrapper: getWrapper(),
      });

      result.current.mutate(weightData);

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockSaveWeightHistory).toHaveBeenCalledWith('test-uid', 75);
    });
  });

  describe('useResetPlan', () => {
    it('should call activityRepository.resetUserPlan and invalidate queries on success', async () => {
      mockResetUserPlan.mockResolvedValue();

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useResetPlan(), {
        wrapper: getWrapper(),
      });

      result.current.mutate();

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockResetUserPlan).toHaveBeenCalledWith('test-uid');
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [USER_QUERY_KEY],
      });
    });
  });

  describe('useResetOnboarding', () => {
    it('should call activityRepository.resetUserOnboarding and invalidate queries on success', async () => {
      mockResetUserOnboarding.mockResolvedValue();

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useResetOnboarding(), {
        wrapper: getWrapper(),
      });

      result.current.mutate();

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockResetUserOnboarding).toHaveBeenCalledWith('test-uid');
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [USER_QUERY_KEY],
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [ACTIVITY_QUERY_KEY],
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [WEIGHT_HISTORY_QUERY_KEY],
      });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [WORKOUT_HISTORY_QUERY_KEY],
      });
    });
  });
});
