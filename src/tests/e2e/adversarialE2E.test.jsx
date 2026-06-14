import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMemoryRouter, RouterProvider, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Import components synchronously
import LoginPage from '../../features/auth/LoginPage';
import DashboardPage from '../../pages/DashboardPage';
import ProfilePage from '../../pages/ProfilePage';
import NutritionPage from '../../pages/NutritionPage';
import OnboardingForm from '../../features/onboarding/OnboardingForm';
import AppLayout from '../../components/layout/AppLayout';
import { useUserProfile } from '../../store/queries/userQueries';
import { AuthProvider, useAuth } from '../../context/AuthContext';

const mockUser = {
  uid: 'test-user-123',
  displayName: 'Titán de Prueba',
  email: 'test@titan.com',
  photoURL: 'https://avatar.com/titan'
};

let currentUser = null;
let mockDb = {
  users: {},
  workouts_history: {},
  weight_history: {},
  food_logs: {}
};

function resetTestState() {
  currentUser = null;
  mockDb = {
    users: {},
    workouts_history: {},
    weight_history: {},
    food_logs: {}
  };
}

const mockReact = React;
let mockAuthContext = null;
const getAuthContext = () => {
  if (!mockAuthContext) {
    mockAuthContext = mockReact.createContext(null);
  }
  return mockAuthContext;
}

// 1. Mock AuthContext
vi.mock('../../context/AuthContext', () => {
  return {
    useAuth: () => mockReact.useContext(getAuthContext()),
    AuthProvider: ({ children }) => {
      const [user, setUser] = mockReact.useState(currentUser);
      const [loading] = mockReact.useState(false);

      mockReact.useEffect(() => {
        globalThis.__setTestUser = (u) => {
          setUser(u);
          currentUser = u;
        };
      }, []);

      const loginWithGoogle = mockReact.useCallback(async () => {
        setUser(mockUser);
        currentUser = mockUser;
        return { user: mockUser };
      }, []);

      const logout = mockReact.useCallback(async () => {
        setUser(null);
        currentUser = null;
      }, []);

      const AuthContext = getAuthContext();
      return (
        <AuthContext.Provider value={{ currentUser: user, loginWithGoogle, logout, loading }}>
          {children}
        </AuthContext.Provider>
      );
    }
  };
});

// 2. Mock Repositories
vi.mock('../../services/firestore/userRepository', () => {
  return {
    userRepository: {
      getUserProfile: vi.fn(async (userId) => {
        if (!userId) throw new Error("No user ID");
        return mockDb.users[userId] || null;
      }),
      createUserProfile: vi.fn(async (userId, data) => {
        mockDb.users[userId] = data;
        return data;
      }),
      updateUserProfile: vi.fn(async (userId, data) => {
        mockDb.users[userId] = { ...mockDb.users[userId], ...data };
        return mockDb.users[userId];
      })
    }
  };
});

let mockSaveWeightHistoryMutate = vi.fn();
let mockResetUserOnboardingSpy = vi.fn();
let mockResetUserPlanSpy = vi.fn();

vi.mock('../../services/firestore/activityRepository', () => {
  return {
    activityRepository: {
      saveActiveWorkout: vi.fn(async (userId, workout) => {
        if (!mockDb.users[userId]) mockDb.users[userId] = {};
        mockDb.users[userId].activeWorkout = workout;
        return workout;
      }),
      completeWorkout: vi.fn(async (userId, workout) => {
        const id = `${userId}_${Date.now()}_${Math.random()}`;
        if (!mockDb.workouts_history[userId]) mockDb.workouts_history[userId] = [];
        const payload = {
          ...workout,
          id,
          userId,
          timestamp: new Date().toISOString()
        };
        mockDb.workouts_history[userId].push(payload);
        if (mockDb.users[userId]) {
          mockDb.users[userId].activeWorkout = null;
        }
        return payload;
      }),
      getWorkoutHistory: vi.fn(async (userId) => {
        return mockDb.workouts_history[userId] || [];
      }),
      saveWeightHistory: vi.fn(async (userId, weight) => {
        mockSaveWeightHistoryMutate(userId, weight);
        const payload = {
          userId,
          date: new Date().toISOString(),
          weight: Number(weight),
          timestamp: new Date().toISOString()
        };
        if (!mockDb.weight_history[userId]) mockDb.weight_history[userId] = [];
        mockDb.weight_history[userId].push(payload);
        return payload;
      }),
      getWeightHistory: vi.fn(async (userId) => {
        return mockDb.weight_history[userId] || [];
      }),
      resetUserPlan: vi.fn(async (userId) => {
        mockResetUserPlanSpy(userId);
        if (mockDb.users[userId]) {
          delete mockDb.users[userId].plan;
          delete mockDb.users[userId].macros;
          mockDb.users[userId].hasPlan = false;
          mockDb.users[userId].currentWeek = 1;
          mockDb.users[userId].currentDay = 1;
        }
      }),
      resetUserOnboarding: vi.fn(async (userId) => {
        mockResetUserOnboardingSpy(userId);
        if (mockDb.users[userId]) {
          delete mockDb.users[userId].plan;
          delete mockDb.users[userId].profile;
          delete mockDb.users[userId].macros;
          mockDb.users[userId].hasPlan = false;
          mockDb.users[userId].currentWeek = 1;
          mockDb.users[userId].currentDay = 1;
        }
        mockDb.workouts_history[userId] = [];
        mockDb.weight_history[userId] = [];
      })
    }
  };
});

let mockSearchAPI = vi.fn();

vi.mock('../../services/openFoodFactsService', () => {
  return {
    openFoodFactsService: {
      search: (...args) => mockSearchAPI(...args),
    }
  };
});

vi.mock('../../services/firestore/nutritionRepository', () => {
  return {
    nutritionRepository: {
      getDailyFoods: vi.fn(async (userId, date) => {
        const userFoods = mockDb.food_logs[userId] || [];
        return userFoods.filter(f => f.date === date);
      }),
      addFoodLog: vi.fn(async (userId, food) => {
        const id = `${userId}_${Date.now()}_${Math.random()}`;
        const payload = {
          id,
          ...food,
          userId,
          timestamp: new Date().toISOString()
        };
        if (!mockDb.food_logs[userId]) mockDb.food_logs[userId] = [];
        mockDb.food_logs[userId].push(payload);
        return payload;
      }),
      deleteFoodLog: vi.fn(async (userId, foodId) => {
        if (mockDb.food_logs[userId]) {
          mockDb.food_logs[userId] = mockDb.food_logs[userId].filter(f => f.id !== foodId);
        }
        return foodId;
      }),
      updateFoodLog: vi.fn(async (userId, foodId, foodData) => {
        if (mockDb.food_logs[userId]) {
          mockDb.food_logs[userId] = mockDb.food_logs[userId].map(f =>
            f.id === foodId ? { ...f, ...foodData } : f
          );
        }
        const updated = mockDb.food_logs[userId]?.find(f => f.id === foodId);
        return updated || { id: foodId, ...foodData };
      })
    }
  };
});

vi.mock('recharts', () => {
  return {
    ResponsiveContainer: ({ children }) => mockReact.createElement('div', { 'data-testid': 'responsive-container' }, children),
    PieChart: ({ children }) => mockReact.createElement('div', { 'data-testid': 'pie-chart' }, children),
    Pie: ({ children }) => mockReact.createElement('div', { 'data-testid': 'pie' }, children),
    Cell: () => mockReact.createElement('div', { 'data-testid': 'cell' }),
  };
});

function ProtectedRoute({ children }) {
  const { currentUser, loading } = useAuth();
  const { data: userProfile, isLoading: profileLoading } = useUserProfile();
  const location = useLocation();

  const loadingState = loading || (!!currentUser && profileLoading);

  if (loadingState) {
    return <div data-testid="loading-spinner">Cargando perfil...</div>;
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  const hasPlan = !!userProfile?.hasPlan;
  const isOnboarding = location.pathname === '/onboarding';
  if (!hasPlan && !isOnboarding) return <Navigate to="/onboarding" replace />;
  if (hasPlan && isOnboarding) return <Navigate to="/dashboard" replace />;

  return children;
}

const getRoutes = () => [
  {
    path: '/login',
    element: <LoginPage />
  },
  {
    path: '/onboarding',
    element: (
      <ProtectedRoute>
        <OnboardingForm />
      </ProtectedRoute>
    )
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'nutrition', element: <NutritionPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ]
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />
  }
];

function renderApp(initialEntries = ['/dashboard']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
        staleTime: 0,
      },
      mutations: {
        retry: false
      }
    }
  });

  const routes = getRoutes();
  const router = createMemoryRouter(routes, {
    initialEntries,
  });

  const utils = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  );

  return {
    ...utils,
    queryClient,
    router
  };
}

describe('Adversarial E2E Verification', () => {
  beforeEach(() => {
    resetTestState();
    vi.clearAllMocks();
    window.alert = vi.fn();
    window.confirm = vi.fn(() => true);
  });

  it('test_nutrition_adversarial_openfoodfacts_error_ui: silent failure and incorrect empty state message when API fails', async () => {
    currentUser = mockUser;
    mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };

    // Mock the API search call to reject with an error
    mockSearchAPI.mockRejectedValue(new Error('OpenFoodFacts API error'));

    renderApp(['/nutrition']);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...')).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...');
    
    // Type in the search query
    fireEvent.change(searchInput, { target: { value: 'Galleta' } });

    // Wait for debounce timer to fire (600ms)
    await new Promise((resolve) => setTimeout(resolve, 800));

    // Wait for the query to execute and finish
    await waitFor(() => {
      // It should display the proper error message
      expect(screen.getByText('OpenFoodFacts API error')).toBeInTheDocument();
      expect(screen.queryByText('No se encontraron resultados globales.')).not.toBeInTheDocument();
    });
  });

  it('test_nutrition_adversarial_save_button_double_submission_risk: manual logging form save buttons have no loading state or disabled property', async () => {
    currentUser = mockUser;
    mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };

    const { nutritionRepository } = await import('../../services/firestore/nutritionRepository');
    vi.mocked(nutritionRepository.addFoodLog).mockImplementation(
      async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { id: 'test-food-id' };
      }
    );

    renderApp(['/nutrition']);

    await waitFor(() => {
      expect(screen.getByText('Entrada Manual')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Entrada Manual'));

    const saveBtn = screen.getByRole('button', { name: /Guardar Alimento/i });
    
    // The save button is not disabled when initialized
    expect(saveBtn).not.toBeDisabled();
    
    // Fill required values so we can submit the form
    fireEvent.change(screen.getByPlaceholderText('Nombre del alimento'), { target: { value: 'Comida Test' } });
    fireEvent.change(screen.getByPlaceholderText('Kcal'), { target: { value: '100' } });
    fireEvent.change(screen.getByPlaceholderText('Prot (g)'), { target: { value: '10' } });
    fireEvent.change(screen.getByPlaceholderText('Carb (g)'), { target: { value: '10' } });
    fireEvent.change(screen.getByPlaceholderText('Grasa (g)'), { target: { value: '2' } });

    // Submit the form
    fireEvent.click(saveBtn);
    
    // The button is disabled during/immediately after click (preventing double submission)
    await waitFor(() => {
      expect(saveBtn).toBeDisabled();
    });
  });

  it('test_profile_adversarial_reset_onboarding_cache_invalidation_gap: reset onboarding does not invalidate weight/workout history query caches', async () => {
    currentUser = mockUser;
    mockDb.users[mockUser.uid] = { profile: { name: 'Titán', weight: 80 }, hasPlan: true };
    mockDb.weight_history[mockUser.uid] = [{ userId: mockUser.uid, weight: 80, timestamp: '2026-06-12T00:00:00Z' }];
    mockDb.workouts_history[mockUser.uid] = [{ userId: mockUser.uid, name: 'Legs', timestamp: '2026-06-12T00:00:00Z' }];

    const { queryClient } = renderApp(['/profile']);

    await waitFor(() => {
      expect(screen.getByText('Reiniciar Todo (Onboarding)')).toBeInTheDocument();
    });

    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    // Trigger Reset Onboarding
    fireEvent.click(screen.getByText('Reiniciar Todo (Onboarding)'));

    // Wait for and click confirmation inside ConfirmModal
    await waitFor(() => {
      expect(screen.getByText('Sí, Borrar Todo')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Sí, Borrar Todo'));

    // Verify resetOnboarding mutation triggers the repository function
    await waitFor(() => {
      expect(mockResetUserOnboardingSpy).toHaveBeenCalledWith(mockUser.uid);
    });

    // Check that invalidateQueries WAS called for weightHistory and workoutHistory keys
    const calledKeys = invalidateSpy.mock.calls.map(call => call[0]?.queryKey);
    const hasWeightHistoryInvalidation = calledKeys.some(key => Array.isArray(key) && key.includes('weightHistory'));
    const hasWorkoutHistoryInvalidation = calledKeys.some(key => Array.isArray(key) && key.includes('workoutHistory'));

    expect(hasWeightHistoryInvalidation).toBe(true);
    expect(hasWorkoutHistoryInvalidation).toBe(true);
  });
});
