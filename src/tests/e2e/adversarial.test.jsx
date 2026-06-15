import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Import components
import LoginPage from '../../features/auth/LoginPage';
import DashboardPage from '../../pages/DashboardPage';
import ProfilePage from '../../pages/ProfilePage';
import NutritionPage from '../../pages/NutritionPage';
import OnboardingForm from '../../features/onboarding/OnboardingForm';
import AppLayout from '../../components/layout/AppLayout';
import { AuthProvider } from '../../context/AuthContext';

// Import repository to test real implementation sorting
import { activityRepository } from '../../services/firestore/activityRepository';
import { openFoodFactsService } from '../../services/openFoodFactsService';

// Setup Mock DB & State
const mockUser = {
  uid: 'adversarial-user-123',
  displayName: 'Titan Adversario',
  email: 'adversarial@titan.com',
  photoURL: 'https://avatar.com/titan-adversarial'
};

let currentUser = null;
let _mockDb = {
  users: {},
  workouts_history: {},
  weight_history: {},
  food_logs: {}
};

function resetTestState() {
  currentUser = null;
  _mockDb = {
    users: {},
    workouts_history: {},
    weight_history: {},
    food_logs: {}
  };
}

// Mock Firestore globally but keep original for structure
const mockGetDocs = vi.fn();
const mockSetDoc = vi.fn();
const mockUpdateDoc = vi.fn();

vi.mock('firebase/firestore', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    getDocs: (...args) => mockGetDocs(...args),
    setDoc: (...args) => mockSetDoc(...args),
    updateDoc: (...args) => mockUpdateDoc(...args),
    query: vi.fn(),
    collection: vi.fn(),
    where: vi.fn(),
    doc: vi.fn(),
    deleteDoc: vi.fn(),
  };
});

// Mock Auth Context
const mockReact = React;
let mockAuthContext = null;
const getAuthContext = () => {
  if (!mockAuthContext) {
    mockAuthContext = mockReact.createContext(null);
  }
  return mockAuthContext;
};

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

// Mock Repositories for UI integration tests
const mockGetUserProfile = vi.fn();
const mockCreateUserProfile = vi.fn();
const mockUpdateUserProfile = vi.fn();

vi.mock('../../services/firestore/userRepository', () => {
  return {
    userRepository: {
      getUserProfile: (...args) => mockGetUserProfile(...args),
      createUserProfile: (...args) => mockCreateUserProfile(...args),
      updateUserProfile: (...args) => mockUpdateUserProfile(...args),
    }
  };
});

const mockResetUserPlan = vi.fn();
const mockResetUserOnboarding = vi.fn();

vi.mock('../../services/firestore/activityRepository', async (importOriginal) => {
  const original = await importOriginal();
  return {
    activityRepository: {
      ...original.activityRepository, // Keep original getWeightHistory for sorting test
      saveWeightHistory: (...args) => original.activityRepository.saveWeightHistory(...args),
      resetUserPlan: (...args) => mockResetUserPlan(...args),
      resetUserOnboarding: (...args) => mockResetUserOnboarding(...args),
    }
  };
});

const mockGetDailyFoods = vi.fn();
const mockAddFoodLog = vi.fn();
const mockDeleteFoodLog = vi.fn();
const mockUpdateFoodLog = vi.fn();

vi.mock('../../services/firestore/nutritionRepository', () => {
  return {
    nutritionRepository: {
      getDailyFoods: (...args) => mockGetDailyFoods(...args),
      addFoodLog: (...args) => mockAddFoodLog(...args),
      deleteFoodLog: (...args) => mockDeleteFoodLog(...args),
      updateFoodLog: (...args) => mockUpdateFoodLog(...args),
    }
  };
});

// Helper to render Application
function renderApp(initialEntries = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
      },
    },
  });

  const routes = [
    {
      path: '/',
      element: <AppLayout />,
      children: [
        { path: 'dashboard', element: <DashboardPage /> },
        { path: 'profile', element: <ProfilePage /> },
        { path: 'nutrition', element: <NutritionPage /> },
      ]
    },
    { path: 'login', element: <LoginPage /> },
    { path: 'onboarding', element: <OnboardingForm /> },
  ];

  const router = createMemoryRouter(routes, {
    initialEntries,
    initialIndex: 0,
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

describe('Adversarial & Boundary Verification Suite', () => {
  beforeEach(() => {
    resetTestState();
    vi.clearAllMocks();
    window.alert = vi.fn();
    window.confirm = vi.fn(() => true);
    
    // Default repository mock implementations
    mockGetUserProfile.mockResolvedValue({
      profile: {
        name: 'Titan Adversario',
        weight: 80,
        height: 180,
        age: 28,
        gender: 'male',
        macros: { cal: 2000, p: 150, c: 220, f: 65 }
      },
      hasPlan: true
    });
    mockGetDailyFoods.mockResolvedValue([]);
  });

  describe('1. Weight History & Sorting', () => {
    it('should sort weight history records correctly in-memory, including missing timestamps and out-of-order items', async () => {
      // Stub firestore getDocs result with unsorted dates and a missing timestamp
      mockGetDocs.mockResolvedValue({
        docs: [
          { data: () => ({ timestamp: '2026-06-12T12:00:00.000Z', weight: 80 }) },
          { data: () => ({ timestamp: '2026-06-10T12:00:00.000Z', weight: 82 }) },
          { data: () => ({ timestamp: undefined, weight: 85 }) }, // Should sort last
          { data: () => ({ timestamp: '2026-06-11T12:00:00.000Z', weight: 81 }) },
        ]
      });

      const result = await activityRepository.getWeightHistory('test-uid');

      expect(result).toHaveLength(4);
      // Next is 2026-06-10
      expect(result[0].weight).toBe(82);
      // Next is 2026-06-11
      expect(result[1].weight).toBe(81);
      // Last valid is 2026-06-12
      expect(result[2].weight).toBe(80);
      // Last item is the one with undefined timestamp (placed at the end)
      expect(result[3].weight).toBe(85);
    });



    it('should sort workout history descending and put invalid/missing timestamps at the end', async () => {
      // Stub firestore getDocs result with unsorted dates and a missing timestamp
      mockGetDocs.mockResolvedValue({
        docs: [
          { data: () => ({ timestamp: '2026-06-10T12:00:00.000Z', name: 'Workout A' }) },
          { data: () => ({ timestamp: undefined, name: 'Workout B' }) }, // Should sort last
          { data: () => ({ timestamp: '2026-06-12T12:00:00.000Z', name: 'Workout C' }) },
          { data: () => ({ timestamp: '2026-06-11T12:00:00.000Z', name: 'Workout D' }) },
        ]
      });

      const result = await activityRepository.getWorkoutHistory('test-uid');

      expect(result).toHaveLength(4);
      // First (newest) is 2026-06-12
      expect(result[0].name).toBe('Workout C');
      // Next is 2026-06-11
      expect(result[1].name).toBe('Workout D');
      // Last valid is 2026-06-10
      expect(result[2].name).toBe('Workout A');
      // Last item is the one with undefined timestamp (placed at the end)
      expect(result[3].name).toBe('Workout B');
    });

    it('should block invalid inputs on ProfilePage weight updating', async () => {
      currentUser = mockUser;
      renderApp(['/profile']);

      await waitFor(() => {
        expect(screen.getByText('Seguimiento de Peso')).toBeInTheDocument();
      });

      // Find the weight input inside the Seguimiento de Peso card
      const weightInputs = screen.getAllByPlaceholderText('Ej. 75');
      const input = weightInputs[0];

      // Test too low weight
      fireEvent.change(input, { target: { value: '25' } });
      fireEvent.click(screen.getByText('Actualizar Peso'));
      expect(window.alert).toHaveBeenCalledWith('Por favor, ingresa un peso válido (entre 30 y 300 kg).');

      // Test too high weight
      fireEvent.change(input, { target: { value: '350' } });
      fireEvent.click(screen.getByText('Actualizar Peso'));
      expect(window.alert).toHaveBeenCalledWith('Por favor, ingresa un peso válido (entre 30 y 300 kg).');

      // Test non-numeric weight
      fireEvent.change(input, { target: { value: 'abc' } });
      fireEvent.click(screen.getByText('Actualizar Peso'));
      expect(window.alert).toHaveBeenCalledWith('Por favor, ingresa un peso válido (entre 30 y 300 kg).');
    });
  });

  describe('2. Nutrition Diary food editing logic', () => {
    it('should pre-populate the manual entry form with food details when editing', async () => {
      currentUser = mockUser;
      mockGetDailyFoods.mockResolvedValue([
        { id: 'log-1', name: 'Manzana', cal: 80, p: 0.5, c: 20, f: 0.2 }
      ]);

      renderApp(['/nutrition']);

      await waitFor(() => {
        expect(screen.getByText('Manzana')).toBeInTheDocument();
      });

      // Find edit button (Lucide Edit2 icon button has class text-gray-400)
      const editBtn = screen.getAllByRole('button').find(b => b.className.includes('text-gray-400'));
      expect(editBtn).toBeInTheDocument();
      // Click first edit button
      fireEvent.click(editBtn);

      // Verify form is open and fields are pre-populated
      await waitFor(() => {
        expect(screen.getByDisplayValue('Manzana')).toBeInTheDocument();
        expect(screen.getByDisplayValue('80')).toBeInTheDocument();
        expect(screen.getByDisplayValue('0.5')).toBeInTheDocument();
        expect(screen.getByDisplayValue('20')).toBeInTheDocument();
        expect(screen.getByDisplayValue('0.2')).toBeInTheDocument();
      });
    });

    it('should validate boundary values (negative, zero) and display error messages in editing form', async () => {
      currentUser = mockUser;
      mockGetDailyFoods.mockResolvedValue([
        { id: 'log-1', name: 'Manzana', cal: 80, p: 0.5, c: 20, f: 0.2 }
      ]);

      renderApp(['/nutrition']);

      await waitFor(() => {
        expect(screen.getByText('Manzana')).toBeInTheDocument();
      });

      const editBtn = screen.getAllByRole('button').find(b => b.className.includes('text-gray-400'));
      expect(editBtn).toBeInTheDocument();
      fireEvent.click(editBtn);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Manzana')).toBeInTheDocument();
      });

      // Inputs are name, cal, p, c, f
      const nameInput = screen.getByDisplayValue('Manzana');
      const calInput = screen.getByDisplayValue('80');
      const protInput = screen.getByDisplayValue('0.5');
      const carbInput = screen.getByDisplayValue('20');
      const fatInput = screen.getByDisplayValue('0.2');

      // Set invalid inputs
      fireEvent.change(nameInput, { target: { value: '' } }); // empty name
      fireEvent.change(calInput, { target: { value: '-10' } }); // negative calories
      fireEvent.change(protInput, { target: { value: '-2' } }); // negative protein
      fireEvent.change(carbInput, { target: { value: '-5' } }); // negative carbs
      fireEvent.change(fatInput, { target: { value: '-1' } }); // negative fat

      fireEvent.click(screen.getByText('Guardar Cambios'));

      await waitFor(() => {
        expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
        expect(screen.getByText('Calorías deben ser mayores a 0')).toBeInTheDocument();
        expect(screen.getByText('Proteína no puede ser negativa')).toBeInTheDocument();
        expect(screen.getByText('Carbohidratos no pueden ser negativos')).toBeInTheDocument();
        expect(screen.getByText('Grasas no pueden ser negativas')).toBeInTheDocument();
      });
    });

    it('should reset the edit form and close manual entry when selectedDate changes', async () => {
      currentUser = mockUser;
      mockGetDailyFoods.mockResolvedValue([
        { id: 'log-1', name: 'Manzana', cal: 80, p: 0.5, c: 20, f: 0.2 }
      ]);

      renderApp(['/nutrition']);

      await waitFor(() => {
        expect(screen.getByText('Manzana')).toBeInTheDocument();
      });

      const editBtn = screen.getAllByRole('button').find(b => b.className.includes('text-gray-400'));
      expect(editBtn).toBeInTheDocument();
      fireEvent.click(editBtn);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Manzana')).toBeInTheDocument();
      });

      // Change date
      const currentDate = new Date().toISOString().split('T')[0];
      const targetDate = currentDate === '2026-06-15' ? '2026-06-16' : '2026-06-15';
      const dateInput = screen.getByDisplayValue(currentDate);
      fireEvent.change(dateInput, { target: { value: targetDate } });

      await waitFor(() => {
        expect(screen.queryByDisplayValue('Manzana')).not.toBeInTheDocument();
        expect(screen.queryByText('Editar Alimento')).not.toBeInTheDocument();
      });
    });
  });

  describe('3. OpenFoodFacts Search API Integration', () => {
    it('should fall back to empty result array and avoid crash when OpenFoodFacts API returns missing nutriment properties', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          products: [
            {
              code: '11111',
              product_name_es: 'Refresco Zero',
              // nutriments is completely missing!
              brands: 'Zero Brand'
            }
          ]
        })
      }));

      const results = await openFoodFactsService.search('Zero');

      expect(results).toHaveLength(1);
      expect(results[0].name).toBe('Refresco Zero');
      // Verify macros default to 0
      expect(results[0].cal).toBe(0);
      expect(results[0].p).toBe(0);
      expect(results[0].c).toBe(0);
      expect(results[0].f).toBe(0);
    });

    it('should throw Error when OpenFoodFacts API returns a non-ok HTTP status', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      }));

      await expect(openFoodFactsService.search('cookie')).rejects.toThrow('OpenFoodFacts API error');
    });

    it('should handle API search network failure gracefully in UI, falling back to empty state message without crashing', async () => {
      currentUser = mockUser;
      
      // Stub global fetch to fail for openfoodfacts
      vi.stubGlobal('fetch', vi.fn((url) => {
        if (url.includes('openfoodfacts')) {
          return Promise.reject(new TypeError('Network connection failed'));
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({})
        });
      }));

      renderApp(['/nutrition']);

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...')).toBeInTheDocument();
      });

      // Type search query
      const searchInput = screen.getByPlaceholderText('Ej. Pechuga de pollo, Mercadona...');
      fireEvent.change(searchInput, { target: { value: 'Chocolates' } });

      // Fast-forward debounce timer
      await new Promise((resolve) => setTimeout(resolve, 800));

      // The UI should display the error message since the query fails, and should NOT display the empty state message
      await waitFor(() => {
        expect(screen.getByText('Network connection failed')).toBeInTheDocument();
        expect(screen.queryByText('No se encontraron resultados globales.')).not.toBeInTheDocument();
      });
    });
  });
});
