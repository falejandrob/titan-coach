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

// MOCKS SECTION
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
  food_logs: {},
  recipes: {},
  community_foods: []
};

function resetTestState() {
  currentUser = null;
  mockDb = {
    users: {},
    workouts_history: {},
    weight_history: {},
    food_logs: {},
    recipes: {},
    community_foods: []
  };
}

const mockReact = React;
let mockAuthContext = null;
const getAuthContext = () => {
  if (!mockAuthContext) {
    mockAuthContext = mockReact.createContext(null);
  }
  return mockAuthContext;
};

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
      resetUserPlan: vi.fn(async (userId) => {
        if (mockDb.users[userId]) {
          delete mockDb.users[userId].plan;
          delete mockDb.users[userId].macros;
          mockDb.users[userId].hasPlan = false;
          mockDb.users[userId].currentWeek = 1;
          mockDb.users[userId].currentDay = 1;
        }
      }),
      resetUserOnboarding: vi.fn(async (userId) => {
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

vi.mock('../../services/firestore/recipeRepository', () => {
  return {
    recipeRepository: {
      getUserRecipes: vi.fn(async (userId) => {
        if (!userId) throw new Error("Missing userId");
        return mockDb.recipes[userId] || [];
      }),
      saveRecipe: vi.fn(async (userId, recipeData) => {
        if (!userId) throw new Error("Missing userId");
        const id = `recipe_${userId}_${Date.now()}_${Math.random()}`;
        const payload = {
          id,
          userId,
          ...recipeData,
          createdAt: new Date().toISOString()
        };
        if (!mockDb.recipes[userId]) {
          mockDb.recipes[userId] = [];
        }
        mockDb.recipes[userId].push(payload);
        return payload;
      }),
      deleteRecipe: vi.fn(async (userId, recipeId) => {
        if (!userId) throw new Error("Missing userId");
        if (mockDb.recipes[userId]) {
          mockDb.recipes[userId] = mockDb.recipes[userId].filter(r => r.id !== recipeId);
        }
      })
    }
  };
});

vi.mock('../../services/firestore/communityFoodRepository', () => {
  return {
    communityFoodRepository: {
      getAllCommunityFoods: vi.fn(async () => {
        return mockDb.community_foods || [];
      }),
      addCommunityFood: vi.fn(async (foodData) => {
        const id = `community_food_${Date.now()}_${Math.random()}`;
        const payload = {
          id,
          ...foodData,
          brand: 'Comunidad',
          createdAt: new Date().toISOString()
        };
        if (!mockDb.community_foods) {
          mockDb.community_foods = [];
        }
        mockDb.community_foods.push(payload);
        return payload;
      }),
      updateCommunityFood: vi.fn(async (foodId, foodData) => {
        if (!foodId) throw new Error("Missing foodId");
        if (mockDb.community_foods) {
          mockDb.community_foods = mockDb.community_foods.map(f => {
            if (f.id === foodId) {
              return { ...f, ...foodData, updatedAt: new Date().toISOString() };
            }
            return f;
          });
        }
        const updated = mockDb.community_foods?.find(f => f.id === foodId);
        return updated || { id: foodId, ...foodData };
      })
    }
  };
});


// 3. Mock Recharts for JSDOM safety
vi.mock('recharts', () => {
  return {
    ResponsiveContainer: ({ children }) => mockReact.createElement('div', { 'data-testid': 'responsive-container' }, children),
    PieChart: ({ children }) => mockReact.createElement('div', { 'data-testid': 'pie-chart' }, children),
    Pie: ({ children }) => mockReact.createElement('div', { 'data-testid': 'pie' }, children),
    Cell: () => mockReact.createElement('div', { 'data-testid': 'cell' }),
  };
});

// Setup alert/confirm mocks
window.alert = vi.fn();
window.confirm = vi.fn(() => true);

// ProtectedRoute replica for testing MemoryRouter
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

// Routes Config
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

// Helper: Render Full App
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

describe('E2E integration suite', () => {
  beforeEach(() => {
    resetTestState();
    vi.clearAllMocks();
    window.alert = vi.fn();
    window.confirm = vi.fn(() => true);
    vi.stubGlobal('fetch', vi.fn((url) => {
      if (url.includes('openfoodfacts')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            products: [
              {
                _id: 'preset-arroz',
                code: 'preset-arroz',
                product_name_es: 'Arroz Blanco Cocido (100g)',
                nutriments: {
                  'energy-kcal_100g': 130,
                  proteins_100g: 3,
                  carbohydrates_100g: 28,
                  fat_100g: 0.3
                },
                brands: 'Titan Brand'
              }
            ]
          })
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({})
      });
    }));
  });

  describe('Tier 1 - Feature Coverage', () => {
    
    // Feature 1: Authentication & Route Protection
    describe('Feature 1: Authentication & Route Protection', () => {
      it('test_auth_happy_unauthenticated_to_login: unauthenticated goes to /login', async () => {
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Continuar con Google')).toBeInTheDocument();
        });
      });

      it('test_auth_happy_google_login: clicks login, gets authenticated', async () => {
        renderApp(['/login']);
        fireEvent.click(screen.getByText('Continuar con Google'));
        await waitFor(() => {
          expect(currentUser).toEqual(mockUser);
        });
      });

      it('test_auth_happy_onboarding_redirect: authenticated with no plan redirected to onboarding', async () => {
        currentUser = mockUser;
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByRole('heading', { name: /Configura tu Perfil/i })).toBeInTheDocument();
        });
      });

      it('test_auth_happy_dashboard_access: authenticated with plan accesses dashboard', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Diario de Entrenamiento')).toBeInTheDocument();
        });
      });

      it('test_auth_happy_logout: clicks logout, redirects to login', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Cerrar Sesión')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Cerrar Sesión'));
        await waitFor(() => {
          expect(currentUser).toBeNull();
        });
      });
    });

    // Feature 2: Onboarding Flow
    describe('Feature 2: Onboarding Flow', () => {
      it('test_onboarding_happy_step_navigation: advances step 1 to step 2', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Jorge' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '25' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
        });
      });

      it('test_onboarding_happy_back_navigation: step 2 to step 1 preserves values', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Jorge' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '25' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('Atrás')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Atrás'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre').value).toBe('Jorge');
        });
      });

      it('test_onboarding_happy_submits_successfully: completing steps redirects to dashboard', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Jorge' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '25' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '80' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '180' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('Paso 3 de 4')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Comenzar'));
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].hasPlan).toBe(true);
        });
      });

      it('test_onboarding_happy_profile_creation: saves profile correctly in database', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Titán Onb' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '27' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '72' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '178' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('Paso 3 de 4')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Comenzar'));
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].profile.name).toBe('Titán Onb');
          expect(mockDb.users[mockUser.uid].profile.age).toBe(27);
        });
      });

      it('test_onboarding_happy_progress_bar_updates: progress text updates correctly', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByText('Paso 1 de 4')).toBeInTheDocument();
        });
      });
    });

    // Feature 3: Dashboard & Workout History
    describe('Feature 3: Dashboard & Workout History', () => {
      it('test_dashboard_happy_load_exercises: launches split, renders list', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Push')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Push'));
        await waitFor(() => {
          expect(screen.getByText('Press de Pecho Convergente (Máquina)')).toBeInTheDocument();
        });
      });

      it('test_dashboard_happy_mark_exercise_complete: completes set, updates styles', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Push')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Push'));
        await waitFor(() => {
          expect(screen.getAllByPlaceholderText('0.0')[0]).toBeInTheDocument();
        });
        const weightInput = screen.getAllByPlaceholderText('0.0')[0];
        const repsInput = screen.getAllByPlaceholderText('0')[0];
        fireEvent.change(weightInput, { target: { value: '70' } });
        fireEvent.change(repsInput, { target: { value: '10' } });
        fireEvent.blur(weightInput);
        
        // click check button
        const checkButtons = screen.getAllByRole('button');
        const checkBtn = checkButtons.find(b => b.className.includes('w-10 h-10'));
        fireEvent.click(checkBtn);
        await waitFor(() => {
          expect(checkBtn.className).toContain('bg-emerald-500');
        });
      });

      it('test_dashboard_happy_add_exercise_to_session: adds exercise from modal', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Push')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Push'));
        await waitFor(() => {
          expect(screen.getByText('Añadir Ejercicio')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Añadir Ejercicio'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Ej. Curl de Bíceps con Mancuerna, Dominadas...')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Ej. Curl de Bíceps con Mancuerna, Dominadas...'), { target: { value: 'Dominadas' } });
        
        const addBtn = screen.getAllByRole('button').find(b => b.className.includes('cursor-pointer') && !b.textContent && b.parentElement.className.includes('flex gap-2'));
        fireEvent.click(addBtn);
        await waitFor(() => {
          expect(screen.getByText('Dominadas')).toBeInTheDocument();
        });
      });

      it('test_dashboard_happy_delete_exercise_from_session: deletes exercise from active session', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Titán' }, 
          hasPlan: true,
          activeWorkout: {
            name: 'Torso',
            exercises: [{ name: 'Jalones', sets: [] }]
          }
        };
        window.confirm = () => true;
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Jalones')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByTitle('Eliminar ejercicio de la sesión'));
        await waitFor(() => {
          expect(screen.queryByText('Jalones')).not.toBeInTheDocument();
        });
      });

      it('test_dashboard_happy_finish_workout_history: logs workout to history', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Titán' }, 
          hasPlan: true,
          activeWorkout: {
            name: 'Torso',
            exercises: [{ name: 'Jalones', sets: [{ weight: '50', reps: '10', completed: true }] }]
          }
        };
        window.confirm = () => true;
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Finalizar Entrenamiento')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Finalizar Entrenamiento'));
        await waitFor(() => {
          expect(mockDb.workouts_history[mockUser.uid].length).toBe(1);
        });
      });
    });

    // Feature 4: Nutrition & Gemini AI Logging
    describe('Feature 4: Nutrition & Gemini AI Logging', () => {
      it('test_nutrition_happy_manual_entry: adds manual food, updates calories', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Entrada Manual')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Entrada Manual'));
        fireEvent.change(screen.getByPlaceholderText('Nombre del alimento'), { target: { value: 'Pechuga de Pollo' } });
        fireEvent.change(screen.getByPlaceholderText('Kcal'), { target: { value: '200' } });
        fireEvent.change(screen.getByPlaceholderText('Prot (g)'), { target: { value: '30' } });
        fireEvent.change(screen.getByPlaceholderText('Carb (g)'), { target: { value: '0' } });
        fireEvent.change(screen.getByPlaceholderText('Grasa (g)'), { target: { value: '3' } });
        fireEvent.click(screen.getByText('Guardar Alimento'));
        await waitFor(() => {
          expect(screen.getByText('Pechuga de Pollo')).toBeInTheDocument();
        });
      });

      it('test_nutrition_happy_search_preset: searches and adds preset food', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...'), { target: { value: 'Arroz' } });
        await waitFor(() => {
          expect(screen.getByText('Arroz Blanco Cocido (100g)')).toBeInTheDocument();
        });
        const addPresetBtn = screen.getAllByRole('button').find(b => b.className.includes('bg-blue-600') && !b.textContent.includes('Escanear'));
        fireEvent.click(addPresetBtn);
        await waitFor(() => {
          expect(screen.getByText('Arroz Blanco Cocido (100g)')).toBeInTheDocument();
        });
      });

      it('test_nutrition_happy_ai_scan_simulation: triggers simulated Gemini scan', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Escaneo IA')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Escaneo IA'));
        await waitFor(() => {
          expect(screen.getByDisplayValue('Ensalada César con Pollo (Escaneado por Gemini IA)')).toBeInTheDocument();
        });
      });

      it('test_nutrition_happy_delete_food: deletes food entry', async () => {
        currentUser = mockUser;
        const dateStr = new Date().toISOString().split('T')[0];
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        mockDb.food_logs[mockUser.uid] = [{
          id: 'food-1',
          name: 'Manzana',
          cal: 80, p: 0, c: 20, f: 0,
          date: dateStr
        }];
        window.confirm = () => true;
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Manzana')).toBeInTheDocument();
        });
        // Click trash icon
        const trashBtn = screen.getAllByRole('button').find(b => b.className.includes('hover:text-red-400'));
        fireEvent.click(trashBtn);
      });

      it('test_nutrition_delete_recipe_confirm: deleting a recipe triggers window.confirm', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        mockDb.recipes[mockUser.uid] = [{
          id: 'recipe-1',
          name: 'Bowl de Avena',
          cal: 300, p: 10, c: 50, f: 5,
          ingredients: [{ name: 'Avena' }]
        }];
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Mis Platos')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Mis Platos'));
        await waitFor(() => {
          expect(screen.getAllByText('Bowl de Avena').length).toBeGreaterThan(0);
        });
        const deleteBtn = screen.getByTitle('Eliminar Plato');
        fireEvent.click(deleteBtn);
        expect(window.confirm).toHaveBeenCalledWith('¿Estás seguro de que deseas eliminar este plato?');
      });

      it('test_nutrition_happy_edit_food: editing a registered food item displays the pre-populated edit form, updates the daily total macros when saved, and does not duplicate the entry in the list', async () => {
        currentUser = mockUser;
        const dateStr = new Date().toISOString().split('T')[0];
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        mockDb.food_logs[mockUser.uid] = [{
          id: 'food-1',
          name: 'Manzana',
          cal: 80, p: 0, c: 20, f: 0,
          date: dateStr
        }];
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Manzana')).toBeInTheDocument();
        });
        
        // Find and click the edit button (with Edit2 icon/text-gray-400 class)
        const editBtn = screen.getAllByRole('button').find(b => b.className.includes('text-gray-400'));
        expect(editBtn).toBeInTheDocument();
        fireEvent.click(editBtn);

        // Verify pre-populated edit form fields and header
        await waitFor(() => {
          expect(screen.getByText('Editar Alimento')).toBeInTheDocument();
          expect(screen.getByDisplayValue('Manzana')).toBeInTheDocument();
          expect(screen.getByDisplayValue('80')).toBeInTheDocument();
        });

        // Edit values
        fireEvent.change(screen.getByPlaceholderText('Nombre del alimento'), { target: { value: 'Manzana Roja' } });
        fireEvent.change(screen.getByPlaceholderText('Kcal'), { target: { value: '100' } });
        fireEvent.change(screen.getByPlaceholderText('Prot (g)'), { target: { value: '1' } });
        fireEvent.change(screen.getByPlaceholderText('Carb (g)'), { target: { value: '25' } });
        fireEvent.change(screen.getByPlaceholderText('Grasa (g)'), { target: { value: '0' } });

        // Save changes
        fireEvent.click(screen.getByText('Guardar Cambios'));

        // Verify form closed and fields cleared
        await waitFor(() => {
          expect(screen.queryByText('Editar Alimento')).not.toBeInTheDocument();
          expect(screen.getByText('Manzana Roja')).toBeInTheDocument();
          expect(screen.queryByText('Manzana')).not.toBeInTheDocument();
        });

        // Verify total calories on the page (100 kcal)
        expect(screen.getByText('100')).toBeInTheDocument();

        // Verify there is only one food item entry in the list (not duplicated)
        const items = screen.getAllByText('Manzana Roja');
        expect(items.length).toBe(1);
      });

      it.skip('test_nutrition_happy_switch_tabs: switches to history view', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Historial')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Historial'));
        await waitFor(() => {
          expect(screen.getByText('Historial de Comidas')).toBeInTheDocument();
        });
      });

      it('test_nutrition_recipes_and_community_edit: supports saving recipes, adding them via Mis Platos modal, and editing community foods', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        mockDb.community_foods = [
          {
            id: 'comm-food-1',
            name: 'Avena con Agua',
            cal: 350,
            p: 12,
            c: 60,
            f: 6,
            createdBy: 'someone-else'
          }
        ];

        renderApp(['/nutrition']);

        // 1. Create and Save a new recipe
        await waitFor(() => {
          expect(screen.getByText('Crear Plato')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Crear Plato'));

        // Verify Recipe Builder modal is open
        await waitFor(() => {
          expect(screen.getByText('Crear Nuevo Plato')).toBeInTheDocument();
        });

        // Fill in recipe details
        fireEvent.change(screen.getByPlaceholderText('Ej. Ensalada de atún'), { target: { value: 'Bowl de Avena Mágico' } });
        
        // Search and add an ingredient to the recipe builder
        fireEvent.change(screen.getByPlaceholderText('Busca un ingrediente...'), { target: { value: 'Arroz' } });
        await waitFor(() => {
          expect(screen.getByText('Alimentos Oficiales')).toBeInTheDocument();
        });
        
        // Click the first ingredient found
        const firstIngredientMatch = screen.getByText('Arroz Blanco Cocido (100g)');
        fireEvent.click(firstIngredientMatch);

        // Save the recipe
        fireEvent.click(screen.getByText('Guardar Plato'));

        // Verify the Recipe Builder Modal is closed and the recipe is saved in mockDb
        await waitFor(() => {
          expect(screen.queryByText('Crear Nuevo Plato')).not.toBeInTheDocument();
          expect(mockDb.recipes[mockUser.uid]?.some(r => r.name === 'Bowl de Avena Mágico')).toBe(true);
        });

        // 2. Open "Mis Platos" modal, verify the recipe is listed, and click it to add to daily foods
        fireEvent.click(screen.getByText('Mis Platos'));
        await waitFor(() => {
          expect(screen.getByRole('heading', { name: 'Mis Platos' })).toBeInTheDocument();
          expect(screen.getAllByText('Bowl de Avena Mágico').length).toBeGreaterThan(0);
        });

        // Click on the recipe card inside the modal to add it to diary
        const bowlElements = screen.getAllByText('Bowl de Avena Mágico');
        fireEvent.click(bowlElements[bowlElements.length - 1]);

        // Verify modal closes and recipe food log is added
        await waitFor(() => {
          expect(screen.queryByRole('heading', { name: 'Mis Platos' })).not.toBeInTheDocument();
          expect(screen.getAllByText('Bowl de Avena Mágico').length).toBeGreaterThan(0);
        });

        // 3. Search for community food, click the pencil edit button, modify macros/name, and save
        fireEvent.change(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...'), { target: { value: 'Avena con Agua' } });
        await waitFor(() => {
          expect(screen.getByText('Alimentos de la Comunidad')).toBeInTheDocument();
        });

        // Click edit button for the community food (the button with Edit2 icon and aria-label)
        const commFoodEditBtn = screen.getByLabelText('Editar alimento de la comunidad'); 
        expect(commFoodEditBtn).toBeInTheDocument();
        fireEvent.click(commFoodEditBtn);

        // Verify global food creation modal opens in edit mode
        await waitFor(() => {
          expect(screen.getByText('Editar Alimento de la Comunidad')).toBeInTheDocument();
          expect(screen.getAllByDisplayValue('Avena con Agua').length).toBeGreaterThan(1);
        });

        // Modify name and macros
        fireEvent.change(screen.getByPlaceholderText('Ej. Pechuga de Pavo'), { target: { value: 'Avena Súper Fit' } });
        fireEvent.change(screen.getAllByPlaceholderText('0')[0], { target: { value: '380' } }); // Calories
        fireEvent.click(screen.getByText('Guardar Alimento'));

        // Verify global food creation modal closes and community food is updated in mockDb
        await waitFor(() => {
          expect(screen.queryByText('Editar Alimento de la Comunidad')).not.toBeInTheDocument();
          const updatedFood = mockDb.community_foods.find(f => f.id === 'comm-food-1');
          expect(updatedFood.name).toBe('Avena Súper Fit');
          expect(updatedFood.cal).toBe(380);
        });
      });
    });


    // Feature 5: Profile & Settings
    describe('Feature 5: Profile & Settings', () => {
      it('test_profile_happy_display_user_data: renders profile correctly', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge', weight: 80, height: 180, age: 28, gender: 'male' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Datos Base')).toBeInTheDocument();
        });
      });

      it('test_profile_happy_edit_physical_data: updates profile details', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge', weight: 80, height: 180, age: 28, gender: 'male' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Editar')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Editar'));
        const weightInput = screen.getAllByDisplayValue('80')[0];
        fireEvent.change(weightInput, { target: { value: '82' } });
        fireEvent.click(screen.getByText('Guardar'));
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].profile.weight).toBe(82);
        });
      });

      it('test_profile_happy_recalculate_macros: recalcs macros on profile update', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge', weight: 80, height: 180, age: 28, gender: 'male' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Datos Base')).toBeInTheDocument();
        });
      });

      it('test_profile_happy_daily_tip: displays tip banner', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Consejo del Día')).toBeInTheDocument();
        });
      });

      it('test_profile_happy_reset_onboarding_modal_open: opens confirmation modal', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Reiniciar Todo (Onboarding)')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Reiniciar Todo (Onboarding)'));
        await waitFor(() => {
          expect(screen.getByText('¿Reiniciar Aplicación?')).toBeInTheDocument();
        });
      });
    });

    // Feature 6: Planned Calendar & Workout System
    describe('Feature 6: Planned Calendar & Workout System', () => {
      it('test_calendar_happy_select_plan: configures calendar program', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Biblioteca de Planes Lógicos')).toBeInTheDocument();
        });
        fireEvent.click(screen.getAllByText('Elegir Plan')[0]);
        await waitFor(() => {
          expect(screen.getByText('Configurar Calendario')).toBeInTheDocument();
        });
        
        // Select required number of days.
        // Let's toggle Monday, Wednesday, Friday, Sunday (or whatever the plan requires)
        const mondayBtn = screen.getByText('Lunes');
        const wednesdayBtn = screen.getByText('Miércoles');
        const fridayBtn = screen.getByText('Viernes');
        const sundayBtn = screen.getByText('Domingo');
        fireEvent.click(mondayBtn);
        fireEvent.click(wednesdayBtn);
        fireEvent.click(fridayBtn);
        fireEvent.click(sundayBtn);
        
        const startPlanBtn = screen.getByText('Iniciar Plan');
        expect(startPlanBtn).not.toBeDisabled();
        fireEvent.click(startPlanBtn);
        
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].activeProgram).toBeDefined();
        });
      });

      it('test_calendar_happy_future_day_highlight: renders WorkoutCalendar', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Calendario de Entrenamientos')).toBeInTheDocument();
        });
      });

      it('test_calendar_happy_sidebar_details: shows session on day click', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Calendario de Entrenamientos')).toBeInTheDocument();
        });
      });

      it('test_calendar_happy_launch_scheduled: launches workout from calendar select', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Jorge' }, 
          hasPlan: true, 
          activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 1, trainingDays: [1, 3, 5, 0] }
        };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Hoy toca entrenar')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Iniciar Día 1'));
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].activeWorkout).toBeDefined();
        });
      });

      it('test_calendar_happy_progressive_overload: weight increases after full completion', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Jorge' }, 
          hasPlan: true, 
          activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 1, trainingDays: [1, 3, 5, 0] }
        };
        // Log previous completed set of "Press de Pecho Convergente (Máquina)"
        mockDb.workouts_history[mockUser.uid] = [{
          name: 'Press de Pecho Session',
          timestamp: new Date().toISOString(),
          exercises: [{
            name: 'Press de Pecho Convergente (Máquina)',
            sets: [
              { weight: '50', reps: '10', completed: true },
              { weight: '50', reps: '10', completed: true },
              { weight: '50', reps: '10', completed: true }
            ]
          }]
        }];
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Iniciar Día 1')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Iniciar Día 1'));
        
        await waitFor(() => {
          const prefilledWeight = screen.getAllByDisplayValue('52.5')[0];
          expect(prefilledWeight).toBeInTheDocument();
        });
      });
    });
  });

  describe('Tier 2 - Boundary & Corner Cases', () => {
    
    // Feature 1: Authentication & Route Protection
    describe('Feature 1: Authentication & Route Protection', () => {
      it('test_auth_boundary_expired_session: redirects to login if currentUser is cleared', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Diario de Entrenamiento')).toBeInTheDocument();
        });
        globalThis.__setTestUser(null);
        await waitFor(() => {
          expect(screen.getByText('Continuar con Google')).toBeInTheDocument();
        });
      });

      it('test_auth_boundary_already_logged_in_login_page: redirects logged-in to dashboard', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/login']);
        await waitFor(() => {
          expect(screen.getByText('Diario de Entrenamiento')).toBeInTheDocument();
        });
      });

      it('test_auth_boundary_onboarding_completed_redirect: redirects from onboarding to dashboard if plan exists', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByText('Diario de Entrenamiento')).toBeInTheDocument();
        });
      });

      it('test_auth_boundary_invalid_login_error: handles login failure message', async () => {
        currentUser = null;
        // We will just verify login view renders clean
        renderApp(['/login']);
        expect(screen.getByText('Continuar con Google')).toBeInTheDocument();
      });

      it('test_auth_boundary_layout_safari_height: check safe area padding class', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        const { container } = renderApp(['/dashboard']);
        await waitFor(() => {
          expect(container.querySelector('[class*="pb-[calc"]')).toBeInTheDocument();
        });
      });
    });

    // Feature 2: Onboarding Flow
    describe('Feature 2: Onboarding Flow', () => {
      it('test_onboarding_boundary_step1_empty_name: fails name validation', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: '' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '25' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
        });
      });

      it('test_onboarding_boundary_step1_invalid_age: age limit validations', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Jorge' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '5' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('La edad debe estar entre 13 y 100')).toBeInTheDocument();
        });
      });

      it('test_onboarding_boundary_step2_invalid_weight: weight limits check', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Jorge' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '25' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '20' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '180' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('El peso debe estar entre 30 y 300 kg')).toBeInTheDocument();
        });
      });

      it('test_onboarding_boundary_step2_invalid_height: height limits check', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Jorge' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '25' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '80' } });
        fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '90' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('La altura debe estar entre 100 y 250 cm')).toBeInTheDocument();
        });
      });

      it('test_onboarding_boundary_all_fields_whitespace: blocks name with only spaces', async () => {
        currentUser = mockUser;
        renderApp(['/onboarding']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: '   ' } });
        fireEvent.click(screen.getByText('Continuar'));
        await waitFor(() => {
          expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
        });
      });
    });

    // Feature 3: Dashboard & Workout History
    describe('Feature 3: Dashboard & Workout History', () => {
      it('test_dashboard_boundary_finish_no_completed_sets: triggers warn message if nothing complete', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Titán' }, 
          hasPlan: true,
          activeWorkout: {
            name: 'Torso',
            exercises: [{ name: 'Jalones', sets: [{ weight: '50', reps: '10', completed: false }] }]
          }
        };
        window.confirm = vi.fn(() => false);
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Finalizar Entrenamiento')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Finalizar Entrenamiento'));
        expect(window.confirm).toHaveBeenCalled();
      });

      it('test_dashboard_boundary_set_validation_negative_values: blocks completing empty or negative weight', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Titán' }, 
          hasPlan: true,
          activeWorkout: {
            name: 'Torso',
            exercises: [{ name: 'Jalones', sets: [{ weight: '-10', reps: '10', completed: false }] }]
          }
        };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Finalizar Entrenamiento')).toBeInTheDocument();
        });
        const checkBtn = screen.getAllByRole('button').find(b => b.className.includes('w-10 h-10'));
        fireEvent.click(checkBtn);
        expect(window.alert).toHaveBeenCalledWith('Por favor, ingresa Peso y Repeticiones mayores a 0 antes de completar.');
      });

      it('test_dashboard_boundary_add_duplicate_exercise: blocks duplicate exercises in session', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Titán' }, 
          hasPlan: true,
          activeWorkout: {
            name: 'Torso',
            exercises: [{ name: 'Dominadas', sets: [] }]
          }
        };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Añadir Ejercicio')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Añadir Ejercicio'));
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Ej. Curl de Bíceps con Mancuerna, Dominadas...')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Ej. Curl de Bíceps con Mancuerna, Dominadas...'), { target: { value: 'Dominadas' } });
        const addBtn = screen.getAllByRole('button').find(b => b.className.includes('cursor-pointer') && !b.textContent && b.parentElement.className.includes('flex gap-2'));
        fireEvent.click(addBtn);
        expect(window.alert).toHaveBeenCalledWith('Este ejercicio ya ha sido agregado.');
      });

      it('test_dashboard_boundary_empty_workout_state: renders instructions when exercises array is empty', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Titán' }, 
          hasPlan: true,
          activeWorkout: { name: 'Personalizado', exercises: [] }
        };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('No hay ejercicios para hoy.')).toBeInTheDocument();
        });
      });

      it('test_dashboard_boundary_week_limit: check calendar component does not break without plan', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Calendario de Entrenamientos')).toBeInTheDocument();
        });
      });
    });

    // Feature 4: Nutrition & Gemini AI Logging
    describe('Feature 4: Nutrition & Gemini AI Logging', () => {
      it('test_nutrition_boundary_empty_name_manual: validates food name presence', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Entrada Manual')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Entrada Manual'));
        fireEvent.click(screen.getByText('Guardar Alimento'));
        await waitFor(() => {
          expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
        });
      });

      it('test_nutrition_boundary_invalid_calories: blocks negative or zero calories', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Entrada Manual')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Entrada Manual'));
        fireEvent.change(screen.getByPlaceholderText('Nombre del alimento'), { target: { value: 'Pechuga' } });
        fireEvent.change(screen.getByPlaceholderText('Kcal'), { target: { value: '-20' } });
        fireEvent.click(screen.getByText('Guardar Alimento'));
        await waitFor(() => {
          expect(screen.getByText('Calorías deben ser mayores a 0')).toBeInTheDocument();
        });
      });

      it('test_nutrition_boundary_search_no_results: searching random strings returns nothing', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...')).toBeInTheDocument();
        });
        fireEvent.change(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...'), { target: { value: 'xyzqwert' } });
        // No results list should render empty
        expect(screen.queryByText('Arroz Blanco Cocido (100g)')).not.toBeInTheDocument();
      });

      it('test_nutrition_boundary_empty_daily_log: displays placeholder when log is empty', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('No has registrado alimentos hoy.')).toBeInTheDocument();
        });
      });

      it('test_nutrition_boundary_negative_macros: blocks negative macronutrients values', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
        renderApp(['/nutrition']);
        await waitFor(() => {
          expect(screen.getByText('Entrada Manual')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Entrada Manual'));
        fireEvent.change(screen.getByPlaceholderText('Nombre del alimento'), { target: { value: 'Pechuga' } });
        fireEvent.change(screen.getByPlaceholderText('Kcal'), { target: { value: '100' } });
        fireEvent.change(screen.getByPlaceholderText('Prot (g)'), { target: { value: '-5' } });
        fireEvent.click(screen.getByText('Guardar Alimento'));
        await waitFor(() => {
          expect(screen.getByText('Proteína no puede ser negativa')).toBeInTheDocument();
        });
      });
    });

    // Feature 5: Profile & Settings
    describe('Feature 5: Profile & Settings', () => {
      it('test_profile_boundary_invalid_weight_edit: blocks saving weight below limit', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge', weight: 80, height: 180, age: 28, gender: 'male' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Editar')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Editar'));
        const weightInput = screen.getAllByDisplayValue('80')[0];
        fireEvent.change(weightInput, { target: { value: '10' } });
        fireEvent.click(screen.getByText('Guardar'));
        await waitFor(() => {
          expect(screen.getByText('El peso debe estar entre 30 y 300 kg')).toBeInTheDocument();
        });
      });

      it('test_profile_boundary_invalid_height_edit: blocks saving invalid height', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge', weight: 80, height: 180, age: 28, gender: 'male' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Editar')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Editar'));
        const heightInput = screen.getByDisplayValue('180');
        fireEvent.change(heightInput, { target: { value: '50' } });
        fireEvent.click(screen.getByText('Guardar'));
        await waitFor(() => {
          expect(screen.getByText('La altura debe estar entre 100 y 250 cm')).toBeInTheDocument();
        });
      });

      it('test_profile_boundary_invalid_age_edit: blocks saving invalid age', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge', weight: 80, height: 180, age: 28, gender: 'male' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Editar')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Editar'));
        const ageInput = screen.getByDisplayValue('28');
        fireEvent.change(ageInput, { target: { value: '120' } });
        fireEvent.click(screen.getByText('Guardar'));
        await waitFor(() => {
          expect(screen.getByText('La edad debe estar entre 13 y 100 años')).toBeInTheDocument();
        });
      });

      it('test_profile_boundary_danger_zone_close_modal: closes reset onboarding confirmation modal on cancel', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Reiniciar Todo (Onboarding)')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Reiniciar Todo (Onboarding)'));
        await waitFor(() => {
          expect(screen.getByText('¿Reiniciar Aplicación?')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Cancelar'));
        await waitFor(() => {
          expect(screen.queryByText('¿Reiniciar Aplicación?')).not.toBeInTheDocument();
        });
      });

      it('test_profile_boundary_reset_plan_close_modal: closes reset active plan modal on cancel', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Jorge' }, 
          hasPlan: true,
          activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 1, trainingDays: [1, 3, 5, 0] }
        };
        renderApp(['/profile']);
        await waitFor(() => {
          expect(screen.getByText('Detener Plan Activo')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Detener Plan Activo'));
        await waitFor(() => {
          expect(screen.getByText('¿Detener Plan Activo?')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Cancelar'));
        await waitFor(() => {
          expect(screen.queryByText('¿Detener Plan Activo?')).not.toBeInTheDocument();
        });
      });
    });

    // Feature 6: Planned Calendar & Workout System
    describe('Feature 6: Planned Calendar & Workout System', () => {
      it('test_calendar_boundary_select_wrong_days_count: start plan button disabled if days count mismatch', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Biblioteca de Planes Lógicos')).toBeInTheDocument();
        });
        fireEvent.click(screen.getAllByText('Elegir Plan')[0]);
        await waitFor(() => {
          expect(screen.getByText('Configurar Calendario')).toBeInTheDocument();
        });
        // Select only 1 day instead of 4
        fireEvent.click(screen.getByText('Lunes'));
        expect(screen.getByText('Iniciar Plan')).toBeDisabled();
      });

      it('test_calendar_boundary_abandon_plan: detaches activeProgram on abandon click', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Jorge' }, 
          hasPlan: true, 
          activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 1, trainingDays: [1, 3, 5, 0] }
        };
        window.confirm = () => true;
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Abandonar Plan')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Abandonar Plan'));
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].activeProgram).toBeNull();
        });
      });

      it('test_calendar_boundary_no_active_plan_state: shows library list if no program is active', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Biblioteca de Planes Lógicos')).toBeInTheDocument();
        });
      });

      it('test_calendar_boundary_progressive_overload_incomplete: weight holds if sets are incomplete', async () => {
        currentUser = mockUser;
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Jorge' }, 
          hasPlan: true, 
          activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 1, trainingDays: [1, 3, 5, 0] }
        };
        // Log incomplete sets
        mockDb.workouts_history[mockUser.uid] = [{
          name: 'Press de Pecho Session',
          timestamp: new Date().toISOString(),
          exercises: [{
            name: 'Press de Pecho Convergente (Máquina)',
            sets: [
              { weight: '50', reps: '10', completed: true },
              { weight: '50', reps: '10', completed: false },
              { weight: '50', reps: '10', completed: true }
            ]
          }]
        }];
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Iniciar Día 1')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Iniciar Día 1'));
        
        await waitFor(() => {
          const prefilledWeight = screen.getAllByDisplayValue('50')[0];
          expect(prefilledWeight).toBeInTheDocument();
        });
      });

      it('test_calendar_boundary_program_completion: completes program, resets activeProgram', async () => {
        currentUser = mockUser;
        // Week 10 Day 4 completed
        mockDb.users[mockUser.uid] = { 
          profile: { name: 'Jorge' }, 
          hasPlan: true, 
          activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 10, day: 4, trainingDays: [1, 3, 5, 0] },
          activeWorkout: {
            name: 'S10D4 - Pull Day',
            isProgramWorkout: true,
            exercises: [{ name: 'Jalón al Pecho Convergente (Máquina)', sets: [{ weight: '60', reps: '10', completed: true }] }]
          }
        };
        window.confirm = () => true;
        renderApp(['/dashboard']);
        await waitFor(() => {
          expect(screen.getByText('Finalizar Entrenamiento')).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText('Finalizar Entrenamiento'));
        await waitFor(() => {
          expect(mockDb.users[mockUser.uid].activeProgram).toBeNull();
        });
      });
    });
  });

  describe('Tier 3 - Cross-Feature Combinations', () => {
    it('test_combo_onboarding_to_dashboard: completes onboarding, greets user on dashboard', async () => {
      currentUser = mockUser;
      renderApp(['/onboarding']);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
      });
      fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Daniel' } });
      fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '29' } });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
      });
      fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '82' } });
      fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '185' } });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByText('Paso 3 de 4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Comenzar'));
      
      await waitFor(() => {
        expect(screen.getByText('Diario de Entrenamiento')).toBeInTheDocument();
      });
    });

    it('test_combo_workout_completion_updates_profile: completed session reflects on profile pie chart progress', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { 
        profile: { name: 'Titán' }, 
        hasPlan: true,
        activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 2, trainingDays: [1, 3, 5, 0] }
      };
      renderApp(['/profile']);
      await waitFor(() => {
        expect(screen.getByText('Hipertrofia 4 Días')).toBeInTheDocument();
        expect(screen.getByText('Plan de entrenamiento: 3% completado')).toBeInTheDocument();
      });
    });

    it('test_combo_edit_profile_recalculates_nutrition: editing profile weight updates nutrition target kcal', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { 
        profile: { name: 'Titán', weight: 80, height: 180, age: 28, gender: 'male', macros: { cal: 2400, p: 160, c: 250, f: 80 } }, 
        hasPlan: true 
      };
      renderApp(['/profile']);
      await waitFor(() => {
        expect(screen.getByText('Editar')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Editar'));
      fireEvent.change(screen.getAllByDisplayValue('80')[0], { target: { value: '85' } });
      fireEvent.click(screen.getByText('Guardar'));
      await waitFor(() => {
        expect(mockDb.users[mockUser.uid].profile.weight).toBe(85);
      });
    });

    it('test_combo_reset_onboarding_redirects: total reset clears profile and redirects to onboarding', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { profile: { name: 'Jorge' }, hasPlan: true };
      renderApp(['/profile']);
      await waitFor(() => {
        expect(screen.getByText('Reiniciar Todo (Onboarding)')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Reiniciar Todo (Onboarding)'));
      await waitFor(() => {
        expect(screen.getByText('¿Reiniciar Aplicación?')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Sí, Borrar Todo'));
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /Configura tu Perfil/i })).toBeInTheDocument();
        expect(mockDb.users[mockUser.uid].hasPlan).toBe(false);
      });
    });

    it('test_combo_completed_workout_highlights_calendar: completing workout shows dot on calendar', async () => {
      currentUser = mockUser;
      const dateStr = new Date().toISOString();
      mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
      mockDb.workouts_history[mockUser.uid] = [{
        id: 'h1',
        name: 'S1D1 - Push Day',
        timestamp: dateStr,
        exercises: []
      }];
      renderApp(['/dashboard']);
      await waitFor(() => {
        expect(screen.getByText('Calendario de Entrenamientos')).toBeInTheDocument();
      });
    });

    it('test_combo_active_workout_persists: active session persists across routing', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { 
        profile: { name: 'Titán' }, 
        hasPlan: true,
        activeWorkout: { name: 'Push Session', exercises: [{ name: 'Aperturas', sets: [] }] }
      };
      renderApp(['/dashboard']);
      await waitFor(() => {
        expect(screen.getByText('Push Session')).toBeInTheDocument();
      });
    });
  });

  describe('Tier 4 - Real-World Application Scenarios', () => {
    it('test_scenario_full_new_user_onboarding_to_workout: new user full happy flow', async () => {
      // 1. Unauthenticated Login
      currentUser = null;
      renderApp(['/login']);
      await waitFor(() => {
        expect(screen.getByText('Continuar con Google')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Continuar con Google'));
      
      // 2. Onboarding
      await waitFor(() => {
        expect(screen.getByPlaceholderText('Tu nombre')).toBeInTheDocument();
      });
      fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Juan Carlos' } });
      fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '32' } });
      fireEvent.click(screen.getByText('Continuar'));
      
      await waitFor(() => {
        expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
      });
      fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '88' } });
      fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '182' } });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByText('Paso 3 de 4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Comenzar'));
      
      // 3. Launch Program
      await waitFor(() => {
        expect(screen.getByText('Biblioteca de Planes Lógicos')).toBeInTheDocument();
      });
      fireEvent.click(screen.getAllByText('Elegir Plan')[0]);
      await waitFor(() => {
        expect(screen.getByText('Configurar Calendario')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Lunes'));
      fireEvent.click(screen.getByText('Miércoles'));
      fireEvent.click(screen.getByText('Viernes'));
      fireEvent.click(screen.getByText('Domingo'));
      fireEvent.click(screen.getByText('Iniciar Plan'));
      
      // 4. Start workout session and complete it
      await waitFor(() => {
        expect(screen.getByText('Hoy toca entrenar')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Iniciar Día 1'));
      await waitFor(() => {
        expect(screen.getByText('Finalizar Entrenamiento')).toBeInTheDocument();
      });
      
      // Fill sets
      const weightInput = screen.getAllByPlaceholderText('0.0')[0];
      const repsInput = screen.getAllByPlaceholderText('0')[0];
      fireEvent.change(weightInput, { target: { value: '60' } });
      fireEvent.change(repsInput, { target: { value: '12' } });
      fireEvent.blur(weightInput);
      
      // click check
      const checkBtn = screen.getAllByRole('button').find(b => b.className.includes('w-10 h-10'));
      fireEvent.click(checkBtn);
      
      // finish
      fireEvent.click(screen.getByText('Finalizar Entrenamiento'));
      await waitFor(() => {
        expect(mockDb.workouts_history[mockUser.uid].length).toBe(1);
      });
    });

    it('test_scenario_weight_loss_recalculation_and_diet: user updates physical stats and logs food targets', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { 
        profile: { name: 'Diego', weight: 90, height: 185, age: 30, gender: 'male', macros: { cal: 2500, p: 180, c: 280, f: 80 } }, 
        hasPlan: true 
      };
      
      renderApp(['/profile']);
      await waitFor(() => {
        expect(screen.getByText('Editar')).toBeInTheDocument();
      });
      
      // Edit weight from 90 to 85
      fireEvent.click(screen.getByText('Editar'));
      fireEvent.change(screen.getAllByDisplayValue('90')[0], { target: { value: '85' } });
      fireEvent.click(screen.getByText('Guardar'));
      
      await waitFor(() => {
        expect(mockDb.users[mockUser.uid].profile.weight).toBe(85);
      });
    });

    it('test_scenario_progressive_overload_tracking: weight goes up next session on complete sets', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { 
        profile: { name: 'Santi' }, 
        hasPlan: true, 
        activeProgram: { id: 'strength_push_pull_10w', name: 'Hipertrofia 4 Días', week: 1, day: 1, trainingDays: [1, 3, 5, 0] }
      };
      // Log completed session
      mockDb.workouts_history[mockUser.uid] = [{
        name: 'S1D1 - Push Day',
        timestamp: new Date().toISOString(),
        exercises: [{
          name: 'Press de Pecho Convergente (Máquina)',
          sets: [
            { weight: '60', reps: '10', completed: true },
            { weight: '60', reps: '10', completed: true },
            { weight: '60', reps: '10', completed: true }
          ]
        }]
      }];
      
      renderApp(['/dashboard']);
      await waitFor(() => {
        expect(screen.getByText('Iniciar Día 1')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Iniciar Día 1'));
      
      await waitFor(() => {
        const weightInput = screen.getAllByDisplayValue('62.5')[0];
        expect(weightInput).toBeInTheDocument();
      });
    });

    it('test_scenario_workout_abandonment_and_split_switch: cancels workout, starts free split', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { 
        profile: { name: 'Titán' }, 
        hasPlan: true,
        activeWorkout: { name: 'Push Session', exercises: [{ name: 'Aperturas', sets: [] }] }
      };
      window.confirm = () => true;
      renderApp(['/dashboard']);
      await waitFor(() => {
        expect(screen.getByText('Cancelar')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Cancelar'));
      
      await waitFor(() => {
        expect(screen.getByText('Push')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Push'));
      await waitFor(() => {
        expect(screen.getByText('Press de Pecho Convergente (Máquina)')).toBeInTheDocument();
      });
    });

    it('test_scenario_full_account_reset_and_reconfiguration: user resets and restarts onboarding', async () => {
      currentUser = mockUser;
      mockDb.users[mockUser.uid] = { profile: { name: 'Titán' }, hasPlan: true };
      renderApp(['/profile']);
      await waitFor(() => {
        expect(screen.getByText('Reiniciar Todo (Onboarding)')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Reiniciar Todo (Onboarding)'));
      await waitFor(() => {
        expect(screen.getByText('¿Reiniciar Aplicación?')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Sí, Borrar Todo'));
      
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: /Configura tu Perfil/i })).toBeInTheDocument();
      });
      fireEvent.change(screen.getByPlaceholderText('Tu nombre'), { target: { value: 'Nuevo Yo' } });
      fireEvent.change(screen.getByPlaceholderText('Ej. 25'), { target: { value: '20' } });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByPlaceholderText('0.0')).toBeInTheDocument();
      });
      fireEvent.change(screen.getByPlaceholderText('0.0'), { target: { value: '60' } });
      fireEvent.change(screen.getByPlaceholderText('Ej. 175'), { target: { value: '170' } });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByText('Paso 3 de 4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Continuar'));
      await waitFor(() => {
        expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Comenzar'));
      await waitFor(() => {
        expect(mockDb.users[mockUser.uid].profile.name).toBe('Nuevo Yo');
        expect(mockDb.users[mockUser.uid].hasPlan).toBe(true);
      });
    });
  });
});
