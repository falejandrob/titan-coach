import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nutritionRepository } from '../../services/firestore/nutritionRepository';
import { useAuth } from '../../context/AuthContext';

export const NUTRITION_QUERY_KEY = 'nutrition';

export function useDailyNutrition(dateStr) {
  const { currentUser } = useAuth();
  
  return useQuery({
    queryKey: [NUTRITION_QUERY_KEY, 'daily', currentUser?.uid, dateStr],
    queryFn: () => nutritionRepository.getDailyNutrition(currentUser.uid, dateStr),
    enabled: !!currentUser?.uid && !!dateStr,
  });
}

export function useWeeklyNutrition(startDateStr, endDateStr) {
  const { currentUser } = useAuth();

  return useQuery({
    queryKey: [NUTRITION_QUERY_KEY, 'weekly', currentUser?.uid, startDateStr, endDateStr],
    queryFn: () => nutritionRepository.getWeeklyNutrition(currentUser.uid, startDateStr, endDateStr),
    enabled: !!currentUser?.uid && !!startDateStr && !!endDateStr,
  });
}

export function useSaveNutrition() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ dateStr, foods, hydration }) => 
      nutritionRepository.saveDailyNutrition(currentUser.uid, dateStr, foods, hydration),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [NUTRITION_QUERY_KEY] });
    },
  });
}

// Note: useUserMacros is not needed because useUserProfile() already returns userData.macros
