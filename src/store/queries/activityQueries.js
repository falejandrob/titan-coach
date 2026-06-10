import { useMutation, useQueryClient } from '@tanstack/react-query';
import { activityRepository } from '../../services/firestore/activityRepository';
import { useAuth } from '../../context/AuthContext';
import { USER_QUERY_KEY } from './userQueries';

export const ACTIVITY_QUERY_KEY = 'activity';

export function useSaveWeightHistory() {
  const { currentUser } = useAuth();

  return useMutation({
    mutationFn: ({ weight }) => activityRepository.saveWeightHistory(currentUser.uid, weight),
  });
}

export function useResetPlan() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => activityRepository.resetUserPlan(currentUser.uid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] });
    },
  });
}

export function useResetOnboarding() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => activityRepository.resetUserOnboarding(currentUser.uid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [ACTIVITY_QUERY_KEY] });
    },
  });
}
