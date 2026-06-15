import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMemoryRouter, RouterProvider, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Import components
import NutritionPage from '../../pages/NutritionPage';
import AppLayout from '../../components/layout/AppLayout';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { useUserProfile } from '../../store/queries/userQueries';
import { recipeRepository } from '../../services/firestore/recipeRepository';
import { communityFoodRepository } from '../../services/firestore/communityFoodRepository';

// Setup Mock DB & State
const mockUser = {
  uid: 'challenger-user-456',
  displayName: 'Titan Challenger',
  email: 'challenger@titan.com',
  photoURL: 'https://avatar.com/titan-challenger'
};

let currentUser = null;
let mockDb = {
  users: {},
  food_logs: {},
  recipes: {},
  community_foods: []
};

function resetTestState() {
  currentUser = null;
  mockDb = {
    users: {},
    food_logs: {},
    recipes: {},
    community_foods: []
  };
}

// Mock Firestore
const mockGetDocs = vi.fn();
const mockSetDoc = vi.fn();
const mockGetDoc = vi.fn();
const mockDeleteDoc = vi.fn();

let docCounter = 0;
vi.mock('firebase/firestore', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    getDocs: (...args) => mockGetDocs(...args),
    setDoc: (...args) => mockSetDoc(...args),
    getDoc: (...args) => mockGetDoc(...args),
    deleteDoc: (...args) => mockDeleteDoc(...args),
    query: vi.fn(),
    collection: vi.fn(),
    where: vi.fn(),
    doc: vi.fn((db, coll, id) => ({ id: id || `mock_ref_${++docCounter}` })),
    orderBy: vi.fn(),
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
        globalThis.__setTestUserChallenger = (u) => {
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

// Mock user repository
const mockGetUserProfile = vi.fn();
vi.mock('../../services/firestore/userRepository', () => {
  return {
    userRepository: {
      getUserProfile: (...args) => mockGetUserProfile(...args),
      createUserProfile: vi.fn(),
      updateUserProfile: vi.fn(),
    }
  };
});

// Mock openFoodFactsService
const mockSearchAPI = vi.fn();
vi.mock('../../services/openFoodFactsService', () => {
  return {
    openFoodFactsService: {
      search: (...args) => mockSearchAPI(...args),
    }
  };
});

// Mock nutritionRepository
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
function renderApp(initialEntries = ['/nutrition']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
        gcTime: 0,
      },
    },
  });

  const routes = [
    {
      path: '/',
      element: <AppLayout />,
      children: [
        { path: 'nutrition', element: <NutritionPage /> },
      ]
    },
    { path: '*', element: <Navigate to="/nutrition" replace /> }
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

describe('Recipes and Community Food - Challenger Suite', () => {
  beforeEach(() => {
    resetTestState();
    vi.clearAllMocks();
    window.alert = vi.fn();
    window.confirm = vi.fn(() => true);

    // Default mocks
    mockGetUserProfile.mockResolvedValue({
      profile: {
        name: 'Titan Challenger',
        weight: 80,
        height: 180,
        age: 28,
        gender: 'male',
        macros: { cal: 2000, p: 150, c: 220, f: 65 }
      },
      hasPlan: true
    });
    mockGetDailyFoods.mockResolvedValue([]);
    mockSearchAPI.mockResolvedValue([]);
  });

  describe('1. Recipe Saving Corner Cases', () => {
    it('allows saving recipe via repository with space-only name and empty/NaN/undefined macros/ingredients (Flaw/Vulnerability)', async () => {
      // Direct call to repository saveRecipe to verify logic boundaries
      const badRecipe = {
        name: '   ', // empty string after trimming, but has length > 0
        ingredients: [], // empty ingredients
        cal: NaN, // NaN calories
        p: undefined, // undefined protein
        c: null, // null carbs
        f: 10
      };

      // Ensure mockSetDoc resolves
      mockSetDoc.mockResolvedValueOnce();

      const result = await recipeRepository.saveRecipe('user-123', badRecipe);
      
      expect(result.name).toBe('   ');
      expect(Number.isNaN(result.cal)).toBe(true);
      expect(result.p).toBeUndefined();
      expect(result.c).toBeNull();
      expect(result.ingredients).toHaveLength(0);
      expect(mockSetDoc).toHaveBeenCalled();
    });

    it('blocks saving recipes with empty names or empty ingredients in UI', async () => {
      currentUser = mockUser;
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('Crear Plato')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Crear Plato'));

      await waitFor(() => {
        expect(screen.getByText('Crear Nuevo Plato')).toBeInTheDocument();
      });

      // The save button should be disabled initially (empty name, empty ingredients)
      const saveBtn = screen.getByRole('button', { name: /Guardar Plato/i });
      expect(saveBtn).toBeDisabled();

      // Enter empty/whitespace name and search/add ingredients, should still be disabled
      fireEvent.change(screen.getByPlaceholderText('Ej. Ensalada de atún'), { target: { value: '   ' } });
      expect(saveBtn).toBeDisabled();
    });
  });

  describe('2. Mis Platos Modal & Cache Invalidation', () => {
    it('can open and close the modal multiple times, deletes recipe and triggers invalidation', async () => {
      currentUser = mockUser;
      
      // Setup mock recipes returned by firestore getDocs
      mockGetDocs.mockResolvedValue({
        docs: [
          {
            id: 'recipe-1',
            data: () => ({
              userId: mockUser.uid,
              name: 'Bowl de Avena',
              ingredients: [{ name: 'Avena', grams: 100 }],
              cal: 350,
              p: 12,
              c: 60,
              f: 6
            })
          }
        ]
      });

      const { queryClient } = renderApp();

      // Invalidate spy
      const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

      // 1. Open modal first time
      await waitFor(() => {
        expect(screen.getByText('Mis Platos')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText('Mis Platos'));

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Mis Platos' })).toBeInTheDocument();
        expect(screen.getAllByText('Bowl de Avena').length).toBeGreaterThan(0);
      });

      // 2. Close modal
      const closeBtn = screen.getAllByRole('button').find(b => b.querySelector('.lucide-x'));
      fireEvent.click(closeBtn);

      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: 'Mis Platos' })).not.toBeInTheDocument();
      });

      // 3. Open modal second time
      fireEvent.click(screen.getByText('Mis Platos'));
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Mis Platos' })).toBeInTheDocument();
      });

      // 4. Click delete recipe button
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ userId: mockUser.uid })
      });
      mockDeleteDoc.mockResolvedValueOnce();

      const deleteBtn = screen.getByTitle('Eliminar Plato');
      fireEvent.click(deleteBtn);

      // Verify delete recipe query invalidation gets called
      await waitFor(() => {
        const calledKeys = invalidateSpy.mock.calls.map(call => call[0]?.queryKey);
        const hasRecipeInvalidation = calledKeys.some(key => Array.isArray(key) && key.includes('recipes'));
        expect(hasRecipeInvalidation).toBe(true);
      });
    });
  });

  describe('3. Global Community Food Duplication', () => {
    it('creates duplicate documents for same/cased name or symbols because no deduplication is implemented (Flaw)', async () => {
      // 1. Let's see what addCommunityFood does directly
      mockSetDoc.mockResolvedValue(undefined);

      const food1 = { name: 'Avena con Agua', cal: 350, p: 10, c: 60, f: 5 };
      const food2 = { name: 'avena con agua', cal: 350, p: 10, c: 60, f: 5 };
      const food3 = { name: 'Avena con Agua!', cal: 350, p: 10, c: 60, f: 5 };

      // Saving all three
      const res1 = await communityFoodRepository.addCommunityFood(food1);
      const res2 = await communityFoodRepository.addCommunityFood(food2);
      const res3 = await communityFoodRepository.addCommunityFood(food3);

      // They get unique IDs and all save successfully in Firestore (no normalization or conflict check)
      expect(res1.id).not.toBe(res2.id);
      expect(res2.id).not.toBe(res3.id);
      expect(mockSetDoc).toHaveBeenCalledTimes(3);
    });
  });
});
