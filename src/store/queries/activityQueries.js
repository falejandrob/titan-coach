import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { activityRepository } from '../../services/firestore/activityRepository';
import { useAuth } from '../../context/AuthContext';
import { USER_QUERY_KEY } from './userQueries';
import { NUTRITION_QUERY_KEY } from './nutritionQueries';

export const ACTIVITY_QUERY_KEY = 'activity';

export function useDailyActivity(dateStr) {
  const { currentUser } = useAuth();

  return useQuery({
    queryKey: [ACTIVITY_QUERY_KEY, 'daily', currentUser?.uid, dateStr],
    queryFn: () => activityRepository.getDailyActivity(currentUser.uid, dateStr),
    enabled: !!currentUser?.uid && !!dateStr,
  });
}

export function useSaveActivity() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ dateStr, data }) => activityRepository.saveDailyActivity(currentUser.uid, dateStr, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [ACTIVITY_QUERY_KEY] });
    },
  });
}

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
      queryClient.invalidateQueries({ queryKey: [NUTRITION_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [ACTIVITY_QUERY_KEY] });
    },
  });
}
