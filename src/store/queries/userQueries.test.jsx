import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useUserProfile, useUpdateUser, useCreateUser, USER_QUERY_KEY } from './userQueries';

let mockCurrentUser = { uid: 'test-uid' };

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: mockCurrentUser,
  }),
}));

const mockGetUserProfile = vi.fn();
const mockCreateUserProfile = vi.fn();
const mockUpdateUserProfile = vi.fn();

vi.mock('../../services/firestore/userRepository', () => ({
  userRepository: {
    getUserProfile: (...args) => mockGetUserProfile(...args),
    createUserProfile: (...args) => mockCreateUserProfile(...args),
    updateUserProfile: (...args) => mockUpdateUserProfile(...args),
  },
}));

describe('userQueries', () => {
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

  describe('useUserProfile', () => {
    it('should call userRepository.getUserProfile(uid) when uid is defined', async () => {
      const mockProfile = { name: 'John Doe', age: 30 };
      mockGetUserProfile.mockResolvedValue(mockProfile);

      const { result } = renderHook(() => useUserProfile(), {
        wrapper: getWrapper(),
      });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockGetUserProfile).toHaveBeenCalledWith('test-uid');
      expect(result.current.data).toEqual(mockProfile);
    });

    it('should be disabled when uid is undefined', async () => {
      mockCurrentUser = null;

      const { result } = renderHook(() => useUserProfile(), {
        wrapper: getWrapper(),
      });

      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(result.current.isPending).toBe(true);
      expect(result.current.fetchStatus).toBe('idle');
      expect(mockGetUserProfile).not.toHaveBeenCalled();
    });
  });

  describe('useUpdateUser', () => {
    it('should call userRepository.updateUserProfile and invalidate query on success', async () => {
      const updateData = { age: 31 };
      mockUpdateUserProfile.mockResolvedValue({ uid: 'test-uid', ...updateData });

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useUpdateUser(), {
        wrapper: getWrapper(),
      });

      result.current.mutate(updateData);

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockUpdateUserProfile).toHaveBeenCalledWith('test-uid', updateData);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [USER_QUERY_KEY, 'test-uid'],
      });
    });
  });

  describe('useCreateUser', () => {
    it('should call userRepository.createUserProfile and invalidate query on success', async () => {
      const newProfile = { name: 'Alice', age: 25 };
      mockCreateUserProfile.mockResolvedValue(newProfile);

      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      const { result } = renderHook(() => useCreateUser(), {
        wrapper: getWrapper(),
      });

      result.current.mutate({ userId: 'new-user-id', data: newProfile });

      await waitFor(() => expect(result.current.isSuccess).toBe(true));

      expect(mockCreateUserProfile).toHaveBeenCalledWith('new-user-id', newProfile);
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: [USER_QUERY_KEY, 'new-user-id'],
      });
    });
  });
});
