import React from 'react';
import { X, Trash2 } from 'lucide-react';
import { BentoCard } from '../ui/BentoCard';

export default function MyRecipesModal({ isOpen, onClose, recipes = [], onAddRecipe, onDeleteRecipe }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <BentoCard className="w-full max-w-xl max-h-[85vh] flex flex-col p-6 border border-white/10 bg-black/90">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Mis Platos</h2>
          <button 
            onClick={onClose} 
            className="p-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3">
          {recipes.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No tienes platos guardados todavía. Usa el creador de platos para guardar tus combinaciones favoritas.
            </p>
          ) : (
            recipes.map((recipe) => {
              // Create ingredient list summary
              const ingredientNames = recipe.ingredients
                ? recipe.ingredients.map(ing => ing.name).join(', ')
                : '';

              return (
                <div 
                  key={recipe.id}
                  onClick={() => {
                    onAddRecipe(recipe);
                    onClose();
                  }}
                  className="w-full text-left p-4 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/10 transition-all cursor-pointer flex items-center justify-between gap-4 group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors truncate">
                      {recipe.name}
                    </p>
                    {ingredientNames && (
                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        {ingredientNames}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs font-mono">
                      <span className="text-white/80 font-bold">{recipe.cal} kcal</span>
                      <span className="text-gray-500">|</span>
                      <span className="text-blue-400">P: {recipe.p}g</span>
                      <span className="text-green-400">C: {recipe.c}g</span>
                      <span className="text-red-400">G: {recipe.f}g</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRecipe(recipe.id, e);
                    }}
                    className="p-2 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors shrink-0"
                    title="Eliminar Plato"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </BentoCard>
    </div>
  );
}
