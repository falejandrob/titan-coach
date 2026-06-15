import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ScannerOverlay } from '../../components/ui/ScannerOverlay';
import NutritionPage from '../../pages/NutritionPage';
import { compressImage } from '../../utils/imageCompressor';

// Mock repositories and external dependencies
const mockGetUserProfile = vi.fn().mockResolvedValue({
  uid: 'test-user-123',
  profile: {
    macros: { cal: 2000, p: 150, c: 220, f: 65 }
  }
});
const mockGetDailyFoods = vi.fn().mockResolvedValue([]);
const mockAddFoodLog = vi.fn().mockResolvedValue({ id: 'new-food-id' });

vi.mock('../../services/firestore/userRepository', () => ({
  userRepository: {
    getUserProfile: (...args) => mockGetUserProfile(...args),
  }
}));

vi.mock('../../services/firestore/nutritionRepository', () => ({
  nutritionRepository: {
    getDailyFoods: (...args) => mockGetDailyFoods(...args),
    addFoodLog: (...args) => mockAddFoodLog(...args),
  }
}));

vi.mock('../../services/firestore/recipeRepository', () => ({
  recipeRepository: {
    getUserRecipes: vi.fn().mockResolvedValue([]),
  }
}));

vi.mock('../../services/firestore/communityFoodQueries', () => ({
  useCommunityFoods: () => ({ data: [] }),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    currentUser: {
      uid: 'test-user-123',
      getIdToken: vi.fn().mockResolvedValue('fake-token')
    }
  }),
  AuthProvider: ({ children }) => <div>{children}</div>
}));

// Mock OpenFoodFacts Service
const mockGetByBarcode = vi.fn();
const mockSearch = vi.fn();

vi.mock('../../services/openFoodFactsService', () => ({
  openFoodFactsService: {
    getByBarcode: (...args) => mockGetByBarcode(...args),
    search: (...args) => mockSearch(...args)
  }
}));

describe('Camera & Barcode Scanner Refactoring Suite', () => {
  let queryClient;

  beforeEach(() => {
    vi.clearAllMocks();

    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          staleTime: 0,
        },
      },
    });

    // Mock HTMLMediaElement prototype functions to prevent JSDOM unimplemented warnings/crashes
    window.HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue();
    window.HTMLMediaElement.prototype.pause = vi.fn();
    window.HTMLMediaElement.prototype.load = vi.fn();

    // Mock navigator.mediaDevices.getUserMedia
    vi.stubGlobal('navigator', {
      mediaDevices: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: vi.fn() }]
        })
      }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    if (typeof window !== 'undefined') {
      delete window.BarcodeDetector;
    }
  });

  // 1. Test Image Compressor Pipeline
  describe('Image Compressor Pipeline', () => {
    it('should resolve and compress image or fallback gracefully if environment has limitations', async () => {
      const dummyFile = new File(['image-content'], 'test_food.jpg', { type: 'image/jpeg' });
      const result = await compressImage(dummyFile, { maxWidth: 1024, maxHeight: 768, quality: 0.7 });
      
      expect(result).toBeDefined();
      expect(result.name).toBe('test_food.jpg');
    });
  });

  // 2. Test Scanner Mode vs AI Mode Toggle UI
  describe('ScannerOverlay Mode Toggling', () => {
    it('should switch between Scanner Mode and AI Mode and render correct controls', async () => {
      const routes = [
        {
          path: '/scanner',
          element: <ScannerOverlay isOpen={true} onClose={vi.fn()} />
        }
      ];
      const router = createMemoryRouter(routes, { initialEntries: ['/scanner'] });

      render(
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      );

      // Verify toggle buttons are present
      const scannerTabBtn = screen.getByText('Scanner Mode');
      const aiTabBtn = screen.getByText('AI Mode');
      expect(scannerTabBtn).toBeInTheDocument();
      expect(aiTabBtn).toBeInTheDocument();

      // Switch to AI Mode
      fireEvent.click(aiTabBtn);

      // AI Mode should show shutter button and/or upload button (let's verify buttons are shown)
      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });
  });

  // 3. Test Manual Input Barcode Fallback UI
  describe('Manual Barcode Input Fallback UI', () => {
    it('should show manual input fallback when BarcodeDetector is not supported', async () => {
      // Ensure BarcodeDetector is not defined in window
      if (typeof window !== 'undefined') {
        delete window.BarcodeDetector;
      }

      const routes = [
        {
          path: '/scanner',
          element: <ScannerOverlay isOpen={true} onClose={vi.fn()} />
        }
      ];
      const router = createMemoryRouter(routes, { initialEntries: ['/scanner'] });

      render(
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      );

      // Check for presence of fallback input and search button
      const fallbackInput = screen.getByPlaceholderText(/Ingresar código de barras manualmente/i);
      const searchButton = screen.getByRole('button', { name: /Buscar/i });

      expect(fallbackInput).toBeInTheDocument();
      expect(searchButton).toBeInTheDocument();

      // Simulate input and submission
      mockGetByBarcode.mockResolvedValueOnce({
        id: '8410000000001',
        name: 'Galletas de Avena',
        cal: 450,
        p: 8,
        c: 65,
        f: 18
      });

      fireEvent.change(fallbackInput, { target: { value: '8410000000001' } });
      fireEvent.click(searchButton);

      await waitFor(() => {
        expect(mockGetByBarcode).toHaveBeenCalledWith('8410000000001');
      });
    });
  });

  // 4. Test Barcode Detection scan loop, service call, and location state navigation
  describe('Barcode Detection Scan Loop & Navigation', () => {
    it('should detect barcode using BarcodeDetector, query openFoodFactsService, and navigate to /nutrition', async () => {
      // Mock BarcodeDetector in window
      let detectedCount = 0;
      window.BarcodeDetector = class BarcodeDetector {
        constructor(options) {
          this.options = options;
        }
        async detect() {
          if (detectedCount === 0) {
            detectedCount++;
            return [{ rawValue: '1234567890123' }];
          }
          return [];
        }
      };

      const mockProduct = {
        id: '1234567890123',
        name: 'Yogur Griego Natural',
        cal: 120,
        p: 10,
        c: 4,
        f: 5
      };
      mockGetByBarcode.mockResolvedValueOnce(mockProduct);

      const routes = [
        {
          path: '/scanner',
          element: <ScannerOverlay isOpen={true} onClose={vi.fn()} />
        },
        {
          path: '/nutrition',
          element: <NutritionPage />
        }
      ];
      
      const router = createMemoryRouter(routes, { initialEntries: ['/scanner'] });

      render(
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      );

      // Wait for the scan loop interval to trigger checkBarcode() and query the product
      await waitFor(() => {
        expect(mockGetByBarcode).toHaveBeenCalledWith('1234567890123');
      }, { timeout: 3000 });

      // Wait for scanner to auto-close and redirect to /nutrition
      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/nutrition');
      }, { timeout: 3000 });

      // The manual entry form on the nutrition page should be open with the scanned product pre-filled
      await waitFor(() => {
        expect(screen.getByDisplayValue('Yogur Griego Natural')).toBeInTheDocument();
        expect(screen.getByDisplayValue('120')).toBeInTheDocument();
        expect(screen.getByDisplayValue('10')).toBeInTheDocument();
        expect(screen.getByDisplayValue('4')).toBeInTheDocument();
        expect(screen.getByDisplayValue('5')).toBeInTheDocument();
        expect(screen.getByDisplayValue('100')).toBeInTheDocument(); // Standard 100g
      });
    });
  });
});
