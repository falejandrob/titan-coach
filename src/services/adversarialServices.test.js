import { describe, it, expect, vi, beforeEach } from 'vitest';
import { activityRepository } from './firestore/activityRepository';
import { openFoodFactsService } from './openFoodFactsService';
import { getDocs, setDoc } from 'firebase/firestore';

// Mock firebase/firestore
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => ({ id: 'mock-doc-ref' })),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteField: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(),
  deleteDoc: vi.fn(),
  getFirestore: vi.fn(),
}));

// Mock '../firebase'
vi.mock('../firebase', () => ({
  db: {},
}));

describe('activityRepository - Weight History (Adversarial)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getWeightHistory sorting & stability', () => {
    it('sorts weights correctly when all timestamps are valid and chronological', async () => {
      const mockDocs = [
        { data: () => ({ weight: 80, timestamp: '2026-06-10T12:00:00Z' }) },
        { data: () => ({ weight: 78, timestamp: '2026-06-12T12:00:00Z' }) },
        { data: () => ({ weight: 79, timestamp: '2026-06-11T12:00:00Z' }) },
      ];
      vi.mocked(getDocs).mockResolvedValue({ docs: mockDocs });

      const result = await activityRepository.getWeightHistory('user-123');

      expect(result[0].weight).toBe(80); // 10th
      expect(result[1].weight).toBe(79); // 11th
      expect(result[2].weight).toBe(78); // 12th
    });

    it('falls back to epoch 0 when timestamp is missing', async () => {
      const mockDocs = [
        { data: () => ({ weight: 80, timestamp: '2026-06-10T12:00:00Z' }) },
        { data: () => ({ weight: 75 }) }, // missing timestamp
      ];
      vi.mocked(getDocs).mockResolvedValue({ docs: mockDocs });

      const result = await activityRepository.getWeightHistory('user-123');

      // The missing timestamp falls back to 0 (1970), so it must be first
      expect(result[0].weight).toBe(75);
      expect(result[1].weight).toBe(80);
    });

    it('vulnerability: breaks sorting stability when timestamp is an invalid date string', async () => {
      const mockDocs = [
        { data: () => ({ weight: 80, timestamp: '2026-06-10T12:00:00Z' }) },
        { data: () => ({ weight: 75, timestamp: 'not-a-valid-date' }) },
        { data: () => ({ weight: 78, timestamp: '2026-06-12T12:00:00Z' }) },
      ];
      vi.mocked(getDocs).mockResolvedValue({ docs: mockDocs });

      const result = await activityRepository.getWeightHistory('user-123');

      // new Date('not-a-valid-date') is NaN.
      // NaN - number is NaN, number - NaN is NaN.
      // In JS, sorting with NaNs causes unstable sorting, where the positions
      // of elements around NaN are undefined and browser-dependent.
      // Let's verify that the function does not crash but produces unstable/weird order.
      expect(result).toBeDefined();
      expect(result.length).toBe(3);
    });
  });

  describe('saveWeightHistory validation gaps', () => {
    it('vulnerability: saves weight as NaN when non-numeric string is provided', async () => {
      let savedPayload = null;
      vi.mocked(setDoc).mockImplementation(async (docRef, payload) => {
        savedPayload = payload;
      });

      const result = await activityRepository.saveWeightHistory('user-123', 'invalid-weight-string');

      expect(savedPayload).not.toBeNull();
      expect(savedPayload.weight).toBeNaN(); // Saves NaN directly to Firestore!
      expect(result.weight).toBeNaN();
    });

    it('vulnerability: saves weight as 0 when empty string is provided', async () => {
      let savedPayload = null;
      vi.mocked(setDoc).mockImplementation(async (docRef, payload) => {
        savedPayload = payload;
      });

      const result = await activityRepository.saveWeightHistory('user-123', '');

      expect(savedPayload.weight).toBe(0); // Saves 0 directly to Firestore!
      expect(result.weight).toBe(0);
    });

    it('vulnerability: saves negative weights without boundary checks', async () => {
      let savedPayload = null;
      vi.mocked(setDoc).mockImplementation(async (docRef, payload) => {
        savedPayload = payload;
      });

      const result = await activityRepository.saveWeightHistory('user-123', -50);

      expect(savedPayload.weight).toBe(-50); // Saves negative weight!
      expect(result.weight).toBe(-50);
    });
  });
});

describe('openFoodFactsService (Adversarial)', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('aborts early and returns empty array if search query is too short', async () => {
    const fetchSpy = vi.mocked(globalThis.fetch);
    const resShort = await openFoodFactsService.search('ab');
    const resEmpty = await openFoodFactsService.search('   ');

    expect(resShort).toEqual([]);
    expect(resEmpty).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('maps valid API search results correctly', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [
          {
            code: '12345',
            product_name_es: 'Galleta de Chocolate',
            brands: 'Titan Bakery',
            nutriments: {
              'energy-kcal_100g': 450.4,
              proteins_100g: 6.2,
              carbohydrates_100g: 60.8,
              fat_100g: 20
            }
          }
        ]
      })
    });

    const results = await openFoodFactsService.search('galleta');

    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      id: '12345',
      name: 'Galleta de Chocolate',
      cal: 450, // Math.round
      p: 6,     // Math.round
      c: 61,    // Math.round
      f: 20,
      brand: 'Titan Bakery'
    });
  });

  it('handles missing or incomplete nutriment fields gracefully', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        products: [
          {
            _id: '9999',
            product_name: 'Solo Nombre',
            nutriments: {} // completely empty
          }
        ]
      })
    });

    const results = await openFoodFactsService.search('solo');

    expect(results).toHaveLength(1);
    expect(results[0]).toEqual({
      id: '9999',
      name: 'Solo Nombre',
      cal: 0,
      p: 0,
      c: 0,
      f: 0,
      brand: ''
    });
  });

  it('throws an error when OpenFoodFacts API returns a non-OK status', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue({
      ok: false,
      status: 429,
      statusText: 'Too Many Requests'
    });

    await expect(openFoodFactsService.search('galleta')).rejects.toThrow('OpenFoodFacts API error');
  });

  it('throws error when fetch network request fails', async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(openFoodFactsService.search('galleta')).rejects.toThrow('Failed to fetch');
  });
});
