/**
 * Comprehensive food database with nutritional information
 * All values are per 100g unless specified otherwise
 */

export const foodDatabase = [
  // Proteínas - Carnes
  { id: 'chicken_breast', name: 'Pechuga de Pollo (100g)', category: 'protein', cal: 165, p: 31, c: 0, f: 3.6 },
  { id: 'turkey_breast', name: 'Pechuga de Pavo (100g)', category: 'protein', cal: 135, p: 30, c: 0, f: 1 },
  { id: 'beef_steak', name: 'Filete de Res (100g)', category: 'protein', cal: 250, p: 26, c: 0, f: 15 },
  { id: 'pork_loin', name: 'Lomo de Cerdo (100g)', category: 'protein', cal: 242, p: 27, c: 0, f: 14 },
  { id: 'salmon', name: 'Salmón (100g)', category: 'protein', cal: 208, p: 20, c: 0, f: 13 },
  { id: 'tuna', name: 'Atún (100g)', category: 'protein', cal: 132, p: 28, c: 0, f: 1.3 },
  
  // Proteínas - Huevos y Lácteos
  { id: 'whole_egg', name: 'Huevo Entero (unidad)', category: 'protein', cal: 70, p: 6, c: 0.6, f: 5 },
  { id: 'egg_white', name: 'Clara de Huevo (100g)', category: 'protein', cal: 52, p: 11, c: 0.7, f: 0.2 },
  { id: 'greek_yogurt', name: 'Yogurt Griego (100g)', category: 'protein', cal: 59, p: 10, c: 3.6, f: 0.4 },
  { id: 'cottage_cheese', name: 'Requesón (100g)', category: 'protein', cal: 98, p: 11, c: 3.4, f: 4.3 },
  { id: 'mozzarella', name: 'Queso Mozzarella (100g)', category: 'protein', cal: 280, p: 28, c: 2.2, f: 17 },
  
  // Carbohidratos - Granos
  { id: 'white_rice', name: 'Arroz Blanco (100g)', category: 'carbs', cal: 130, p: 2.7, c: 28, f: 0.3 },
  { id: 'brown_rice', name: 'Arroz Integral (100g)', category: 'carbs', cal: 111, p: 2.6, c: 23, f: 0.9 },
  { id: 'oats', name: 'Avena (50g)', category: 'carbs', cal: 190, p: 8, c: 33, f: 3.5 },
  { id: 'quinoa', name: 'Quinoa (100g)', category: 'carbs', cal: 120, p: 4.4, c: 21, f: 1.9 },
  { id: 'pasta', name: 'Pasta (100g)', category: 'carbs', cal: 131, p: 5, c: 25, f: 1.1 },
  { id: 'whole_bread', name: 'Pan Integral (rebanada)', category: 'carbs', cal: 69, p: 3.6, c: 12, f: 1.1 },
  
  // Carbohidratos - Tubérculos
  { id: 'sweet_potato', name: 'Camote (100g)', category: 'carbs', cal: 86, p: 1.6, c: 20, f: 0.1 },
  { id: 'potato', name: 'Papa (100g)', category: 'carbs', cal: 77, p: 2, c: 17, f: 0.1 },
  { id: 'yuca', name: 'Yuca (100g)', category: 'carbs', cal: 159, p: 1.4, c: 38, f: 0.3 },
  
  // Legumbres
  { id: 'black_beans', name: 'Frijoles Negros (100g)', category: 'carbs', cal: 132, p: 8.9, c: 24, f: 0.5 },
  { id: 'lentils', name: 'Lentejas (100g)', category: 'carbs', cal: 116, p: 9, c: 20, f: 0.4 },
  { id: 'chickpeas', name: 'Garbanzos (100g)', category: 'carbs', cal: 164, p: 8.9, c: 27, f: 2.6 },
  
  // Frutas
  { id: 'banana', name: 'Plátano (unidad)', category: 'carbs', cal: 105, p: 1.3, c: 27, f: 0.4 },
  { id: 'apple', name: 'Manzana (unidad)', category: 'carbs', cal: 95, p: 0.5, c: 25, f: 0.3 },
  { id: 'orange', name: 'Naranja (unidad)', category: 'carbs', cal: 62, p: 1.2, c: 15, f: 0.2 },
  { id: 'strawberry', name: 'Fresas (100g)', category: 'carbs', cal: 32, p: 0.7, c: 7.7, f: 0.3 },
  { id: 'blueberry', name: 'Arándanos (100g)', category: 'carbs', cal: 57, p: 0.7, c: 14, f: 0.3 },
  { id: 'watermelon', name: 'Sandía (100g)', category: 'carbs', cal: 30, p: 0.6, c: 7.6, f: 0.2 },
  { id: 'mango', name: 'Mango (100g)', category: 'carbs', cal: 60, p: 0.8, c: 15, f: 0.4 },
  
  // Verduras
  { id: 'broccoli', name: 'Brócoli (100g)', category: 'vegetables', cal: 34, p: 2.8, c: 7, f: 0.4 },
  { id: 'spinach', name: 'Espinaca (100g)', category: 'vegetables', cal: 23, p: 2.9, c: 3.6, f: 0.4 },
  { id: 'lettuce', name: 'Lechuga (100g)', category: 'vegetables', cal: 15, p: 1.4, c: 2.9, f: 0.2 },
  { id: 'tomato', name: 'Tomate (100g)', category: 'vegetables', cal: 18, p: 0.9, c: 3.9, f: 0.2 },
  { id: 'cucumber', name: 'Pepino (100g)', category: 'vegetables', cal: 16, p: 0.7, c: 3.6, f: 0.1 },
  { id: 'carrot', name: 'Zanahoria (100g)', category: 'vegetables', cal: 41, p: 0.9, c: 10, f: 0.2 },
  { id: 'bell_pepper', name: 'Pimiento (100g)', category: 'vegetables', cal: 31, p: 1, c: 6, f: 0.3 },
  
  // Grasas Saludables
  { id: 'avocado', name: 'Aguacate (100g)', category: 'fats', cal: 160, p: 2, c: 9, f: 15 },
  { id: 'almonds', name: 'Almendras (30g)', category: 'fats', cal: 170, p: 6, c: 6, f: 15 },
  { id: 'walnuts', name: 'Nueces (30g)', category: 'fats', cal: 185, p: 4.3, c: 3.9, f: 18.5 },
  { id: 'peanuts', name: 'Cacahuates (30g)', category: 'fats', cal: 161, p: 7, c: 4.6, f: 14 },
  { id: 'cashews', name: 'Anacardos (30g)', category: 'fats', cal: 157, p: 5, c: 9, f: 12 },
  { id: 'olive_oil', name: 'Aceite de Oliva (1 cda)', category: 'fats', cal: 119, p: 0, c: 0, f: 13.5 },
  { id: 'peanut_butter', name: 'Mantequilla de Maní (1 cda)', category: 'fats', cal: 94, p: 4, c: 3.5, f: 8 },
  
  // Snacks y Otros
  { id: 'protein_shake', name: 'Batido de Proteína (1 scoop)', category: 'protein', cal: 120, p: 24, c: 3, f: 1.5 },
  { id: 'whey_protein', name: 'Proteína Whey (30g)', category: 'protein', cal: 110, p: 24, c: 2, f: 1 },
  { id: 'milk_whole', name: 'Leche Entera (250ml)', category: 'protein', cal: 149, p: 7.7, c: 11.7, f: 7.9 },
  { id: 'milk_skim', name: 'Leche Descremada (250ml)', category: 'protein', cal: 83, p: 8.3, c: 12.2, f: 0.2 },
  { id: 'dark_chocolate', name: 'Chocolate Negro (30g)', category: 'carbs', cal: 170, p: 2, c: 13, f: 12 },
  { id: 'honey', name: 'Miel (1 cda)', category: 'carbs', cal: 64, p: 0.1, c: 17, f: 0 },
];

/**
 * Search foods by name
 * @param {string} query - Search query
 * @returns {Array} - Filtered food items
 */
export function searchFoods(query) {
  if (!query || query.trim() === '') {
    return foodDatabase;
  }
  
  const lowerQuery = query.toLowerCase();
  return foodDatabase.filter(food => 
    food.name.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Get foods by category
 * @param {string} category - Food category
 * @returns {Array} - Foods in that category
 */
export function getFoodsByCategory(category) {
  return foodDatabase.filter(food => food.category === category);
}

/**
 * Get food by ID
 * @param {string} id - Food ID
 * @returns {Object|null} - Food item or null
 */
export function getFoodById(id) {
  return foodDatabase.find(food => food.id === id) || null;
}
