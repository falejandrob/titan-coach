import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { communityFoodRepository } from '../../services/firestore/communityFoodRepository';
import { useAuth } from '../../context/AuthContext';

export function useCommunityFoods() {
  return useQuery({
    queryKey: ['community_foods'],
    queryFn: () => communityFoodRepository.getAllCommunityFoods(),
    staleTime: 1000 * 60 * 30, // cache for 30 minutes
  });
}

export function useAddCommunityFood() {
  const queryClient = useQueryClient();
  const { currentUser } = useAuth();

  return useMutation({
    mutationFn: (foodData) => communityFoodRepository.addCommunityFood({
      ...foodData,
      createdBy: currentUser?.uid || 'unknown'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community_foods'] });
    }
  });
}

export function useUpdateCommunityFood() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ foodId, foodData }) => communityFoodRepository.updateCommunityFood(foodId, foodData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['community_foods'] });
    }
  });
}
