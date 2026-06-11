import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userRepository } from '../../services/firestore/userRepository';
import { useAuth } from '../../context/AuthContext';

export const USER_QUERY_KEY = 'userProfile';

export function useUserProfile() {
  const { currentUser } = useAuth();

  return useQuery({
    queryKey: [USER_QUERY_KEY, currentUser?.uid],
    queryFn: async () => {
      const data = await userRepository.getUserProfile(currentUser.uid);
      return data;
    },
    enabled: !!currentUser?.uid,
    staleTime: 1000 * 60 * 10, // 10 min
  });
}

export function useUpdateUser() {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => userRepository.updateUserProfile(currentUser.uid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY, currentUser.uid] });
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, data }) => userRepository.createUserProfile(userId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [USER_QUERY_KEY, variables.userId] });
    },
  });
}
