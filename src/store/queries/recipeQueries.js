import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { recipeRepository } from '../../services/firestore/recipeRepository';
import { useAuth } from '../../context/AuthContext';

export function useUserRecipes() {
  const { currentUser } = useAuth();
  return useQuery({
    queryKey: ['recipes', currentUser?.uid],
    queryFn: () => recipeRepository.getUserRecipes(currentUser.uid),
    enabled: !!currentUser?.uid,
    staleTime: 1000 * 60 * 5 // 5 mins
  });
}

export function useSaveRecipe() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recipeData) => {
      if (!currentUser?.uid) {
        throw new Error("No user authenticated");
      }
      return recipeRepository.saveRecipe(currentUser.uid, recipeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes', currentUser?.uid] });
    }
  });
}

export function useDeleteRecipe() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recipeId) => recipeRepository.deleteRecipe(currentUser.uid, recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes', currentUser?.uid] });
    }
  });
}

export function useUpdateRecipe() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ recipeId, recipeData }) => {
      if (!currentUser?.uid) {
        throw new Error("No user authenticated");
      }
      return recipeRepository.updateRecipe(currentUser.uid, recipeId, recipeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes', currentUser?.uid] });
    }
  });
}
