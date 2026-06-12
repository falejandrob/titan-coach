import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useUpdateFoodLog, useOpenFoodFactsSearch, NUTRITION_QUERY_KEY } from './nutritionQueries';

let mockCurrentUser = { uid: 'test-uid' };

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
  }),
}));

const mockUpdateFoodLog = vi.fn();

vi.mock('../../services/firestore/nutritionRepository', () => ({
  nutritionRepository: {
    updateFoodLog: (...args) => mockUpdateFoodLog(...args),
  },
}));

const mockSearch = vi.fn();

vi.mock('../../services/openFoodFactsService', () => ({
  openFoodFactsService: {
    search: (...args) => mockSearch(...args),
  },
}));

describe('nutritionQueries', () => {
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

  describe('useUpdateFoodLog', () => {
    it('should call nutritionRepository.updateFoodLog and invalidate cache on success', async () => {
      const date = '2026-06-12';
      const foodId = 'food-123';
      const foodData = { name: 'Apple Updated', cal: 60 };
      
      mockUpdateFoodLog.mockResolvedValue({ id: foodId, ...foodData, date });
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useUpdateFoodLog(date), {
        wrapper: getWrapper(),
      });

      result.current.mutate({ foodId, foodData });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockUpdateFoodLog).toHaveBeenCalledWith('test-uid', foodId, { ...foodData, date });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [NUTRITION_QUERY_KEY, 'test-uid', date],
      });
    });
  });

  describe('useOpenFoodFactsSearch', () => {
    it('should call openFoodFactsService.search when query length is > 2', async () => {
      const searchQuery = 'cookie';
      const mockResults = [{ id: '123', name: 'Cookie', cal: 150 }];
      mockSearch.mockResolvedValue(mockResults);

      const { result } = renderHook(() => useOpenFoodFactsSearch(searchQuery), {
        wrapper: getWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockSearch).toHaveBeenCalledWith(searchQuery);
      expect(result.current.data).toEqual(mockResults);
    });

    it('should be disabled when query length is <= 2', async () => {
      const searchQuery = 'co';

      const { result } = renderHook(() => useOpenFoodFactsSearch(searchQuery), {
        wrapper: getWrapper(),
      });

      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(result.current.isPending).toBe(true);
      expect(result.current.fetchStatus).toBe('idle');
      expect(mockSearch).not.toHaveBeenCalled();
    });
  });
});
