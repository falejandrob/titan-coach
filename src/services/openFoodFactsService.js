export const openFoodFactsService = {
  search: async (searchQuery) => {
    if (!searchQuery || searchQuery.trim().length <= 2) {
      return [];
    }
    const url = `https://world.openfoodfacts.net/cgi/search.pl?search_terms=${encodeURIComponent(searchQuery)}&search_simple=1&action=process&json=1&page_size=12&lc=es&countries_tags_es=españa`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error('OpenFoodFacts API error');
    }
    const data = await res.json();
    if (!data.products) return [];
    return data.products
      .filter(p => p.product_name || p.product_name_es)
      .map(p => ({
        id: p.code || p._id,
        name: p.product_name_es || p.product_name || 'Desconocido',
        cal: Math.round(p.nutriments?.['energy-kcal_100g'] || p.nutriments?.['energy-kcal'] || 0),
        p: Math.round(p.nutriments?.proteins_100g || p.nutriments?.proteins || 0),
        c: Math.round(p.nutriments?.carbohydrates_100g || p.nutriments?.carbohydrates || 0),
        f: Math.round(p.nutriments?.fat_100g || p.nutriments?.fat || 0),
        brand: p.brands || ''
      }));
  },
  getByBarcode: async (barcode) => {
    if (!barcode || barcode.trim() === '') {
      return null;
    }
    try {
      const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.status === 1 && data.product) {
          const p = data.product;
          return {
            id: p.code || p._id || barcode,
            name: p.product_name_es || p.product_name || 'Desconocido',
            cal: Math.round(p.nutriments?.['energy-kcal_100g'] || p.nutriments?.['energy-kcal'] || 0),
            p: Math.round(p.nutriments?.proteins_100g || p.nutriments?.proteins || 0),
            c: Math.round(p.nutriments?.carbohydrates_100g || p.nutriments?.carbohydrates || 0),
            f: Math.round(p.nutriments?.fat_100g || p.nutriments?.fat || 0),
            brand: p.brands || ''
          };
        }
      }
    } catch (err) {
      console.warn("Single product query failed, trying search fallback:", err);
    }

    try {
      const results = await openFoodFactsService.search(barcode);
      if (results && results.length > 0) {
        return results[0];
      }
    } catch (err) {
      console.error("Search fallback failed:", err);
    }
    return null;
  }
};

