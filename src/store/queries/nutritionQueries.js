import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { nutritionRepository } from '../../services/firestore/nutritionRepository';
import { openFoodFactsService } from '../../services/openFoodFactsService';
import { useAuth } from '../../context/AuthContext';

export const NUTRITION_QUERY_KEY = 'nutrition';

export function useDailyFoods(date) {
  const { currentUser } = useAuth();
  
  return useQuery({
    queryKey: [NUTRITION_QUERY_KEY, currentUser?.uid, date],
    queryFn: () => nutritionRepository.getDailyFoods(currentUser?.uid, date),
    enabled: !!currentUser?.uid && !!date,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

export function useAddFoodLog(date) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (food) => nutritionRepository.addFoodLog(currentUser.uid, { ...food, date }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [NUTRITION_QUERY_KEY, currentUser.uid, date] });
    }
  });
}

export function useDeleteFoodLog(date) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (foodId) => nutritionRepository.deleteFoodLog(currentUser.uid, foodId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [NUTRITION_QUERY_KEY, currentUser.uid, date] });
    }
  });
}

export function useUpdateFoodLog(date) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ foodId, foodData }) => nutritionRepository.updateFoodLog(currentUser.uid, foodId, { ...foodData, date }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [NUTRITION_QUERY_KEY, currentUser.uid, date] });
    }
  });
}

export function useOpenFoodFactsSearch(searchQuery) {
  return useQuery({
    queryKey: ['openFoodFactsSearch', searchQuery],
    queryFn: () => openFoodFactsService.search(searchQuery),
    enabled: !!searchQuery && searchQuery.trim().length > 2,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
}

