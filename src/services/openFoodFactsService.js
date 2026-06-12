export const openFoodFactsService = {
  search: async (searchQuery) => {
    if (!searchQuery || searchQuery.trim().length <= 2) {
      return [];
    }
    const url = `https://world.openfoodfacts.net/api/v2/search?search_terms=${encodeURIComponent(searchQuery)}&fields=code,product_name,product_name_es,brands,nutriments&page_size=12&lc=es&countries_tags_en=spain`;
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
  }
};
