import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, X, ChevronRight } from 'lucide-react';
import { BentoCard } from '../ui/BentoCard';
import { Button } from '../ui/Button';
import { useOpenFoodFactsSearch } from '../../store/queries/nutritionQueries';
import { useSaveRecipe, useUpdateRecipe } from '../../store/queries/recipeQueries';
import { useCommunityFoods } from '../../store/queries/communityFoodQueries';

export default function RecipeBuilderModal({ onClose, recipeToEdit }) {
  const [recipeName, setRecipeName] = useState(recipeToEdit?.name || '');
  const [ingredients, setIngredients] = useState(recipeToEdit?.ingredients || []);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  
  const saveRecipeMutation = useSaveRecipe();
  const updateRecipeMutation = useUpdateRecipe();
  
  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 600);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const { data: searchResults, isFetching } = useOpenFoodFactsSearch(debouncedSearchQuery);
  const { data: communityFoods = [] } = useCommunityFoods();
  
  const rawApiResults = searchQuery.trim().length > 2 ? (searchResults || []) : [];
  const communityResults = searchQuery.trim().length > 2 
    ? communityFoods.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];
    
  const apiResults = [...communityResults, ...rawApiResults];

  const addIngredient = (food) => {
    const defaultGrams = 100;
    setIngredients(prev => [...prev, {
      ...food,
      uid: Math.random().toString(36).substring(7),
      grams: defaultGrams
    }]);
    setSearchQuery('');
  };

  const removeIngredient = (uid) => {
    setIngredients(prev => prev.filter(ing => ing.uid !== uid));
  };

  const updateIngredientGrams = (uid, grams) => {
    setIngredients(prev => prev.map(ing => {
      if (ing.uid === uid) {
        return { ...ing, grams: Number(grams) };
      }
      return ing;
    }));
  };

  // Calculate Totals
  const totals = ingredients.reduce((acc, item) => {
    const ratio = item.grams / 100;
    acc.cal += (item.cal * ratio);
    acc.p += (item.p * ratio);
    acc.c += (item.c * ratio);
    acc.f += (item.f * ratio);
    return acc;
  }, { cal: 0, p: 0, c: 0, f: 0 });

  const handleSaveRecipe = () => {
    if (!recipeName.trim() || ingredients.length === 0) return;
    
    const payload = {
      name: recipeName,
      ingredients,
      cal: Math.round(totals.cal),
      p: Math.round(totals.p),
      c: Math.round(totals.c),
      f: Math.round(totals.f)
    };

    if (recipeToEdit?.id) {
      updateRecipeMutation.mutate({
        recipeId: recipeToEdit.id,
        recipeData: payload
      }, {
        onSuccess: () => onClose()
      });
    } else {
      saveRecipeMutation.mutate(payload, {
        onSuccess: () => onClose()
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <BentoCard className="w-full max-w-2xl max-h-[90vh] flex flex-col p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">{recipeToEdit ? 'Editar Plato' : 'Crear Nuevo Plato'}</h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-6">
          {/* Name Input */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Nombre del Plato</label>
            <input 
              type="text" 
              placeholder="Ej. Ensalada de atún"
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-sm text-white focus:border-blue-500 outline-none transition-colors"
            />
          </div>

          {/* Search Ingredients */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Buscar Ingredientes</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Busca un ingrediente..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm text-white focus:border-blue-500 outline-none transition-colors"
              />
              {isFetching && <div className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />}
            </div>
            
            {/* Search Results Dropdown */}
            {(communityResults.length > 0 || rawApiResults.length > 0) && (
              <div className="absolute z-10 w-full max-w-[calc(100%-2rem)] mt-1 bg-[#111] border border-white/10 rounded-xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
                {communityResults.length > 0 && (
                  <>
                    <div className="px-4 py-2 text-[10px] uppercase text-gray-500 font-bold bg-white/[0.02] border-b border-white/5 sticky top-0 z-20 backdrop-blur-md">
                      Alimentos de la Comunidad
                    </div>
                    {communityResults.map(item => (
                      <button 
                        key={item.id}
                        onClick={() => addIngredient(item)}
                        className="w-full text-left p-3 hover:bg-white/5 flex items-center justify-between group transition-colors border-b border-white/5 last:border-0"
                      >
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{item.name}</p>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {item.cal} kcal por 100g
                          </p>
                        </div>
                        <Plus size={16} className="text-gray-600 group-hover:text-blue-400" />
                      </button>
                    ))}
                  </>
                )}
                
                {rawApiResults.length > 0 && (
                  <>
                    <div className="px-4 py-2 text-[10px] uppercase text-gray-500 font-bold bg-white/[0.02] border-b border-white/5 sticky top-0 z-20 backdrop-blur-md">
                      Alimentos Oficiales
                    </div>
                    {rawApiResults.map(item => (
                      <button 
                        key={item.id}
                        onClick={() => addIngredient(item)}
                        className="w-full text-left p-3 hover:bg-white/5 flex items-center justify-between group transition-colors border-b border-white/5 last:border-0"
                      >
                        <div>
                          <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{item.name}</p>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            {item.cal} kcal por 100g
                          </p>
                        </div>
                        <Plus size={16} className="text-gray-600 group-hover:text-blue-400" />
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Ingredients List */}
          {ingredients.length > 0 && (
            <div className="space-y-3">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Ingredientes ({ingredients.length})</label>
              <div className="space-y-2">
                {ingredients.map(ing => (
                  <div key={ing.uid} className="flex items-center gap-3 bg-white/[0.02] border border-white/5 p-3 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-white truncate">{ing.name}</p>
                      <p className="text-[10px] text-gray-500">
                        {Math.round(ing.cal * (ing.grams / 100))} kcal ? P: {Math.round(ing.p * (ing.grams / 100))}g ? C: {Math.round(ing.c * (ing.grams / 100))}g ? F: {Math.round(ing.f * (ing.grams / 100))}g
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number"
                        min="1"
                        value={ing.grams}
                        onChange={(e) => updateIngredientGrams(ing.uid, e.target.value)}
                        className="w-20 bg-black/50 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:border-blue-500 outline-none"
                      />
                      <span className="text-xs text-gray-500 font-medium">g</span>
                      <button 
                        onClick={() => removeIngredient(ing.uid)}
                        className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-lg ml-1 transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Total Summary */}
          <div className="bg-gradient-to-br from-blue-900/20 to-black border border-blue-500/20 rounded-xl p-4">
            <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-3">Total del Plato</h3>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-bold">Kcal</p>
                <p className="text-lg font-mono font-bold text-white">{Math.round(totals.cal)}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-bold">Prot</p>
                <p className="text-lg font-mono font-bold text-white">{Math.round(totals.p)}<span className="text-xs">g</span></p>
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-bold">Carb</p>
                <p className="text-lg font-mono font-bold text-white">{Math.round(totals.c)}<span className="text-xs">g</span></p>
              </div>
              <div>
                <p className="text-[10px] text-gray-500 uppercase font-bold">Grasa</p>
                <p className="text-lg font-mono font-bold text-white">{Math.round(totals.f)}<span className="text-xs">g</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-white/10 flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleSaveRecipe} 
            disabled={!recipeName.trim() || ingredients.length === 0 || saveRecipeMutation.isPending || updateRecipeMutation.isPending}
            isLoading={saveRecipeMutation.isPending || updateRecipeMutation.isPending}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold"
          >
            {recipeToEdit ? 'Actualizar Plato' : 'Guardar Plato'}
          </Button>
        </div>
      </BentoCard>
    </div>
  );
}
