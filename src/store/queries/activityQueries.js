import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { activityRepository } from '../../services/firestore/activityRepository';
import { useAuth } from '../../context/AuthContext';
import { USER_QUERY_KEY } from './userQueries';

export const ACTIVITY_QUERY_KEY = 'activity';
export const WORKOUT_HISTORY_QUERY_KEY = 'workoutHistory';
export const WEIGHT_HISTORY_QUERY_KEY = 'weightHistory';

export function useWorkoutHistory() {
  const { currentUser } = useAuth();

  return useQuery({
    queryKey: [WORKOUT_HISTORY_QUERY_KEY, currentUser?.uid],
    queryFn: () => activityRepository.getWorkoutHistory(currentUser?.uid),
    enabled: !!currentUser?.uid,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSaveActiveWorkout() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (workout) => activityRepository.saveActiveWorkout(currentUser.uid, workout),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY, currentUser.uid] });
    },
  });
}

export function useCompleteWorkout() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (workout) => activityRepository.completeWorkout(currentUser.uid, workout),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY, currentUser.uid] });
      queryClient.invalidateQueries({ queryKey: [WORKOUT_HISTORY_QUERY_KEY, currentUser.uid] });
    },
  });
}

export function useWeightHistory() {
  const { currentUser } = useAuth();

  return useQuery({
    queryKey: [WEIGHT_HISTORY_QUERY_KEY, currentUser?.uid],
    queryFn: () => activityRepository.getWeightHistory(currentUser?.uid),
    enabled: !!currentUser?.uid,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useSaveWeightHistory() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ weight }) => activityRepository.saveWeightHistory(currentUser.uid, weight),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [WEIGHT_HISTORY_QUERY_KEY, currentUser.uid] });
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY, currentUser.uid] });
    }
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
      queryClient.invalidateQueries({ queryKey: [WEIGHT_HISTORY_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [WORKOUT_HISTORY_QUERY_KEY] });
    },
  });
}
