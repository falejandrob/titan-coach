// Comprehensive food database with 100+ common foods in Spanish
export const foodDatabase = [
  // Proteínas - Carnes
  { id: 1, name: 'Pechuga de Pollo (100g)', category: 'Proteína', cal: 165, p: 31, c: 0, f: 3.6 },
  { id: 2, name: 'Pechuga de Pavo (100g)', category: 'Proteína', cal: 135, p: 30, c: 0, f: 1.5 },
  { id: 3, name: 'Carne de Res Magra (100g)', category: 'Proteína', cal: 250, p: 26, c: 0, f: 15 },
  { id: 4, name: 'Lomo de Cerdo (100g)', category: 'Proteína', cal: 143, p: 27, c: 0, f: 3.5 },
  { id: 5, name: 'Atún en Lata (100g)', category: 'Proteína', cal: 116, p: 26, c: 0, f: 0.8 },
  { id: 6, name: 'Salmón (100g)', category: 'Proteína', cal: 208, p: 20, c: 0, f: 13 },
  { id: 7, name: 'Tilapia (100g)', category: 'Proteína', cal: 128, p: 26, c: 0, f: 2.7 },
  
  // Proteínas - Huevos y Lácteos
  { id: 8, name: 'Huevo Entero (1 unidad)', category: 'Proteína', cal: 70, p: 6, c: 0.6, f: 5 },
  { id: 9, name: 'Clara de Huevo (1 unidad)', category: 'Proteína', cal: 17, p: 3.6, c: 0.2, f: 0 },
  { id: 10, name: 'Queso Cottage (100g)', category: 'Proteína', cal: 98, p: 11, c: 3.4, f: 4.3 },
  { id: 11, name: 'Queso Panela (100g)', category: 'Proteína', cal: 221, p: 21, c: 2.8, f: 14 },
  { id: 12, name: 'Yogur Griego Natural (100g)', category: 'Proteína', cal: 97, p: 10, c: 3.6, f: 5 },
  { id: 13, name: 'Leche Descremada (1 taza)', category: 'Proteína', cal: 83, p: 8.3, c: 12, f: 0.2 },
  { id: 14, name: 'Leche Entera (1 taza)', category: 'Proteína', cal: 149, p: 7.7, c: 12, f: 8 },
  
  // Proteínas - Vegetales
  { id: 15, name: 'Lentejas Cocidas (100g)', category: 'Proteína', cal: 116, p: 9, c: 20, f: 0.4 },
  { id: 16, name: 'Garbanzos Cocidos (100g)', category: 'Proteína', cal: 164, p: 8.9, c: 27, f: 2.6 },
  { id: 17, name: 'Frijoles Negros (100g)', category: 'Proteína', cal: 132, p: 8.9, c: 24, f: 0.5 },
  { id: 18, name: 'Tofu (100g)', category: 'Proteína', cal: 76, p: 8, c: 1.9, f: 4.8 },
  { id: 19, name: 'Edamame (100g)', category: 'Proteína', cal: 121, p: 11, c: 10, f: 5 },
  
  // Carbohidratos - Granos y Cereales
  { id: 20, name: 'Arroz Blanco Cocido (100g)', category: 'Carbohidrato', cal: 130, p: 2.7, c: 28, f: 0.3 },
  { id: 21, name: 'Arroz Integral Cocido (100g)', category: 'Carbohidrato', cal: 112, p: 2.6, c: 24, f: 0.9 },
  { id: 22, name: 'Pasta Cocida (100g)', category: 'Carbohidrato', cal: 131, p: 5, c: 25, f: 1.1 },
  { id: 23, name: 'Avena Cruda (50g)', category: 'Carbohidrato', cal: 190, p: 8, c: 33, f: 3.5 },
  { id: 24, name: 'Quinoa Cocida (100g)', category: 'Carbohidrato', cal: 120, p: 4.4, c: 21, f: 1.9 },
  { id: 25, name: 'Pan Integral (1 rebanada)', category: 'Carbohidrato', cal: 69, p: 3.6, c: 12, f: 1.2 },
  { id: 26, name: 'Pan Blanco (1 rebanada)', category: 'Carbohidrato', cal: 75, p: 2.5, c: 14, f: 1 },
  { id: 27, name: 'Tortilla de Maíz (1 unidad)', category: 'Carbohidrato', cal: 52, p: 1.4, c: 11, f: 0.7 },
  { id: 28, name: 'Tortilla de Harina (1 unidad)', category: 'Carbohidrato', cal: 90, p: 2.4, c: 15, f: 2.3 },
  
  // Carbohidratos - Tubérculos
  { id: 29, name: 'Papa Cocida (100g)', category: 'Carbohidrato', cal: 77, p: 2, c: 17, f: 0.1 },
  { id: 30, name: 'Camote Cocido (100g)', category: 'Carbohidrato', cal: 90, p: 2, c: 21, f: 0.2 },
  { id: 31, name: 'Yuca Cocida (100g)', category: 'Carbohidrato', cal: 112, p: 0.6, c: 27, f: 0.2 },
  
  // Frutas
  { id: 32, name: 'Plátano (1 unidad mediana)', category: 'Fruta', cal: 105, p: 1.3, c: 27, f: 0.4 },
  { id: 33, name: 'Manzana (1 unidad mediana)', category: 'Fruta', cal: 95, p: 0.5, c: 25, f: 0.3 },
  { id: 34, name: 'Naranja (1 unidad mediana)', category: 'Fruta', cal: 62, p: 1.2, c: 15, f: 0.2 },
  { id: 35, name: 'Fresas (100g)', category: 'Fruta', cal: 32, p: 0.7, c: 8, f: 0.3 },
  { id: 36, name: 'Uvas (100g)', category: 'Fruta', cal: 69, p: 0.7, c: 18, f: 0.2 },
  { id: 37, name: 'Sandía (100g)', category: 'Fruta', cal: 30, p: 0.6, c: 8, f: 0.2 },
  { id: 38, name: 'Piña (100g)', category: 'Fruta', cal: 50, p: 0.5, c: 13, f: 0.1 },
  { id: 39, name: 'Mango (1 unidad mediana)', category: 'Fruta', cal: 135, p: 1.1, c: 35, f: 0.6 },
  { id: 40, name: 'Pera (1 unidad mediana)', category: 'Fruta', cal: 101, p: 0.6, c: 27, f: 0.2 },
  { id: 41, name: 'Durazno (1 unidad mediana)', category: 'Fruta', cal: 59, p: 1.4, c: 14, f: 0.4 },
  { id: 42, name: 'Kiwi (1 unidad)', category: 'Fruta', cal: 42, p: 0.8, c: 10, f: 0.4 },
  { id: 43, name: 'Arándanos (100g)', category: 'Fruta', cal: 57, p: 0.7, c: 14, f: 0.3 },
  
  // Verduras
  { id: 44, name: 'Brócoli (100g)', category: 'Verdura', cal: 34, p: 2.8, c: 7, f: 0.4 },
  { id: 45, name: 'Espinaca (100g)', category: 'Verdura', cal: 23, p: 2.9, c: 3.6, f: 0.4 },
  { id: 46, name: 'Lechuga (100g)', category: 'Verdura', cal: 15, p: 1.4, c: 2.9, f: 0.2 },
  { id: 47, name: 'Tomate (1 unidad mediana)', category: 'Verdura', cal: 22, p: 1.1, c: 4.8, f: 0.2 },
  { id: 48, name: 'Zanahoria (100g)', category: 'Verdura', cal: 41, p: 0.9, c: 10, f: 0.2 },
  { id: 49, name: 'Pepino (100g)', category: 'Verdura', cal: 16, p: 0.7, c: 3.6, f: 0.1 },
  { id: 50, name: 'Pimiento (100g)', category: 'Verdura', cal: 31, p: 1, c: 6, f: 0.3 },
  { id: 51, name: 'Cebolla (100g)', category: 'Verdura', cal: 40, p: 1.1, c: 9, f: 0.1 },
  { id: 52, name: 'Aguacate (1/2 unidad)', category: 'Grasa', cal: 120, p: 1.5, c: 6, f: 11 },
  { id: 53, name: 'Calabacín (100g)', category: 'Verdura', cal: 17, p: 1.2, c: 3.1, f: 0.3 },
  { id: 54, name: 'Coliflor (100g)', category: 'Verdura', cal: 25, p: 1.9, c: 5, f: 0.3 },
  { id: 55, name: 'Ejotes (100g)', category: 'Verdura', cal: 31, p: 1.8, c: 7, f: 0.2 },
  
  // Grasas Saludables
  { id: 56, name: 'Almendras (30g)', category: 'Grasa', cal: 173, p: 6.3, c: 6, f: 15 },
  { id: 57, name: 'Nueces (30g)', category: 'Grasa', cal: 196, p: 4.6, c: 4, f: 20 },
  { id: 58, name: 'Cacahuates (30g)', category: 'Grasa', cal: 166, p: 7.3, c: 6, f: 14 },
  { id: 59, name: 'Pistaches (30g)', category: 'Grasa', cal: 159, p: 6, c: 8, f: 13 },
  { id: 60, name: 'Aceite de Oliva (1 cdta)', category: 'Grasa', cal: 40, p: 0, c: 0, f: 4.5 },
  { id: 61, name: 'Mantequilla de Maní (1 cda)', category: 'Grasa', cal: 94, p: 4, c: 3.5, f: 8 },
  { id: 62, name: 'Aceite de Coco (1 cdta)', category: 'Grasa', cal: 40, p: 0, c: 0, f: 4.5 },
  { id: 63, name: 'Semillas de Chía (1 cda)', category: 'Grasa', cal: 58, p: 2, c: 5, f: 3.7 },
  { id: 64, name: 'Semillas de Girasol (30g)', category: 'Grasa', cal: 175, p: 5.8, c: 6, f: 15 },
  
  // Snacks y Suplementos
  { id: 65, name: 'Proteína en Polvo (1 scoop)', category: 'Suplemento', cal: 120, p: 24, c: 3, f: 1.5 },
  { id: 66, name: 'Barrita de Proteína', category: 'Snack', cal: 200, p: 20, c: 21, f: 7 },
  { id: 67, name: 'Palomitas Naturales (30g)', category: 'Snack', cal: 110, p: 3.5, c: 22, f: 1.3 },
  { id: 68, name: 'Galletas de Arroz (2 uds)', category: 'Snack', cal: 70, p: 1.4, c: 15, f: 0.5 },
  
  // Bebidas
  { id: 69, name: 'Café Negro (1 taza)', category: 'Bebida', cal: 2, p: 0.3, c: 0, f: 0 },
  { id: 70, name: 'Té Verde (1 taza)', category: 'Bebida', cal: 2, p: 0, c: 0, f: 0 },
  { id: 71, name: 'Jugo Naranja Natural (1 taza)', category: 'Bebida', cal: 112, p: 1.7, c: 26, f: 0.5 },
  { id: 72, name: 'Leche de Almendras (1 taza)', category: 'Bebida', cal: 39, p: 1.5, c: 3.4, f: 2.9 },
  
  // Platos Preparados
  { id: 73, name: 'Ensalada César con Pollo', category: 'Plato', cal: 450, p: 35, c: 18, f: 25 },
  { id: 74, name: 'Sándwich de Pavo', category: 'Plato', cal: 320, p: 24, c: 38, f: 8 },
  { id: 75, name: 'Bowl Quinoa con Vegetales', category: 'Plato', cal: 380, p: 12, c: 55, f: 12 },
  { id: 76, name: 'Tacos de Pollo (2 uds)', category: 'Plato', cal: 400, p: 28, c: 36, f: 15 },
  { id: 77, name: 'Burrito de Frijoles', category: 'Plato', cal: 470, p: 18, c: 65, f: 14 },
  { id: 78, name: 'Ensalada Griega', category: 'Plato', cal: 280, p: 8, c: 16, f: 20 },
  { id: 79, name: 'Sopa de Pollo (1 tazón)', category: 'Plato', cal: 150, p: 12, c: 18, f: 3 },
  { id: 80, name: 'Omelette 3 Huevos', category: 'Plato', cal: 240, p: 20, c: 6, f: 15 },
  
  // Postres
  { id: 81, name: 'Chocolate 70% Cacao (30g)', category: 'Dulce', cal: 170, p: 2.2, c: 13, f: 12 },
  { id: 82, name: 'Helado Vainilla (100g)', category: 'Dulce', cal: 207, p: 3.5, c: 24, f: 11 },
  { id: 83, name: 'Galletas Avena (2 uds)', category: 'Dulce', cal: 130, p: 2, c: 19, f: 5 },
  
  // Condimentos
  { id: 84, name: 'Salsa de Tomate (2 cdas)', category: 'Condimento', cal: 20, p: 0.5, c: 4.5, f: 0 },
  { id: 85, name: 'Mayonesa (1 cda)', category: 'Condimento', cal: 94, p: 0.1, c: 0.1, f: 10.3 },
  { id: 86, name: 'Mostaza (1 cda)', category: 'Condimento', cal: 10, p: 0.6, c: 1, f: 0.6 },
  { id: 87, name: 'Salsa Picante (1 cda)', category: 'Condimento', cal: 5, p: 0.2, c: 1, f: 0.1 },
  { id: 88, name: 'Guacamole (2 cdas)', category: 'Condimento', cal: 50, p: 0.6, c: 2.5, f: 4.5 },
  
  // Desayunos
  { id: 89, name: 'Pancakes Proteína (2 uds)', category: 'Plato', cal: 280, p: 22, c: 32, f: 7 },
  { id: 90, name: 'Tostadas Francesas (2 uds)', category: 'Plato', cal: 310, p: 11, c: 36, f: 13 },
  { id: 91, name: 'Bowl Avena con Frutas', category: 'Plato', cal: 320, p: 10, c: 58, f: 6 },
  { id: 92, name: 'Smoothie Proteína', category: 'Bebida', cal: 250, p: 25, c: 30, f: 4 },
  
  // Más Proteínas
  { id: 93, name: 'Camarones (100g)', category: 'Proteína', cal: 99, p: 24, c: 0.2, f: 0.3 },
  { id: 94, name: 'Bacalao (100g)', category: 'Proteína', cal: 82, p: 18, c: 0, f: 0.7 },
  { id: 95, name: 'Pechuga de Pato (100g)', category: 'Proteína', cal: 201, p: 23.5, c: 0, f: 11.2 },
  
  // Más Carbohidratos
  { id: 96, name: 'Cuscús Cocido (100g)', category: 'Carbohidrato', cal: 112, p: 3.8, c: 23, f: 0.2 },
  { id: 97, name: 'Bulgur Cocido (100g)', category: 'Carbohidrato', cal: 83, p: 3.1, c: 18.6, f: 0.2 },
  { id: 98, name: 'Cereal Integral (30g)', category: 'Carbohidrato', cal: 110, p: 3, c: 23, f: 1 },
  { id: 99, name: 'Granola (30g)', category: 'Carbohidrato', cal: 140, p: 3.5, c: 18, f: 6 },
  { id: 100, name: 'Miel (1 cda)', category: 'Carbohidrato', cal: 64, p: 0.1, c: 17, f: 0 },
];

// Helper functions
export function searchFoods(query) {
  if (!query) return foodDatabase;
  
  const lowerQuery = query.toLowerCase();
  return foodDatabase.filter(food => 
    food.name.toLowerCase().includes(lowerQuery) ||
    food.category.toLowerCase().includes(lowerQuery)
  );
}

export function getFoodsByCategory(category) {
  if (!category || category === 'Todos') return foodDatabase;
  return foodDatabase.filter(food => food.category === category);
}

export function getCategories() {
  const categories = ['Todos', ...new Set(foodDatabase.map(food => food.category))];
  return categories.sort();
}

export function getFoodById(id) {
  return foodDatabase.find(food => food.id === id);
}
