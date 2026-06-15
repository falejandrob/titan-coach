import React, { useState } from 'react';
import { X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { BentoCard } from '../ui/BentoCard';
import { Button } from '../ui/Button';

export default function MyRecipesModal({ isOpen, onClose, recipes = [], onAddRecipe, onDeleteRecipe, onEditRecipe }) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  if (!isOpen) return null;

  const totalPages = Math.ceil(recipes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentRecipes = recipes.slice(startIndex, startIndex + itemsPerPage);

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
            currentRecipes.map((recipe) => {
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
                  
                  <div className="flex flex-col gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditRecipe(recipe);
                      }}
                      className="p-2 text-gray-500 hover:text-blue-400 hover:bg-white/10 rounded-lg transition-colors"
                      title="Editar Plato"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteRecipe(recipe.id, e);
                      }}
                      className="p-2 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors"
                      title="Eliminar Plato"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1 px-3"
            >
              <ChevronLeft size={16} />
              Anterior
            </Button>
            <span className="text-xs text-gray-500 font-medium">
              Página {currentPage} de {totalPages}
            </span>
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 px-3"
            >
              Siguiente
              <ChevronRight size={16} />
            </Button>
          </div>
        )}
      </BentoCard>
    </div>
  );
}
