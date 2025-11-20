import React, { useState } from 'react';
import { Camera, Search, Plus } from 'lucide-react';

export default function NutritionPage() {
  const [searchQuery, setSearchQuery] = useState('');

  // Mock Data para simular búsqueda
  const mockFoods = [
    { id: 1, name: 'Pechuga de Pollo (100g)', cal: 165, p: 31, c: 0, f: 3.6 },
    { id: 2, name: 'Arroz Blanco (100g)', cal: 130, p: 2.7, c: 28, f: 0.3 },
    { id: 3, name: 'Huevo Mediano', cal: 70, p: 6, c: 0.6, f: 5 },
    { id: 4, name: 'Avena (50g)', cal: 190, p: 8, c: 33, f: 3.5 },
  ];

  const filteredFoods = mockFoods.filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-white mb-2">Nutrición Inteligente</h1>
        <p className="text-gray-400">Registra tus comidas o usa la IA para analizar tu plato.</p>
      </header>

      {/* AI Camera Section */}
      <div className="bg-gradient-to-r from-emerald-900 to-teal-900 rounded-2xl p-8 border border-emerald-800 text-center relative overflow-hidden">
        <div className="relative z-10">
          <Camera className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Escanear Comida con IA</h2>
          <p className="text-emerald-200 mb-6 max-w-md mx-auto">
            Sube una foto de tu plato y nuestra IA calculará las calorías y macros automáticamente.
          </p>
          <button className="bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-8 rounded-full shadow-lg transition transform hover:scale-105">
            Abrir Cámara
          </button>
        </div>
        {/* Decorative circles */}
        <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-teal-500/10 rounded-full translate-x-1/3 translate-y-1/3"></div>
      </div>

      {/* Manual Search Section */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-xl font-bold text-white mb-4">Registro Manual</h3>
        
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Buscar alimento (ej: Pollo, Arroz...)" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-3 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
          />
        </div>

        <div className="space-y-3">
          {filteredFoods.map(food => (
            <div key={food.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition">
              <div>
                <p className="font-bold text-white">{food.name}</p>
                <p className="text-sm text-gray-400">
                  {food.cal} kcal • P: {food.p}g • C: {food.c}g • G: {food.f}g
                </p>
              </div>
              <button className="p-2 bg-blue-600 hover:bg-blue-500 rounded-full text-white transition">
                <Plus className="w-5 h-5" />
              </button>
            </div>
          ))}
          {filteredFoods.length === 0 && (
            <p className="text-center text-gray-500 py-4">No se encontraron alimentos.</p>
          )}
        </div>
      </div>
    </div>
  );
}