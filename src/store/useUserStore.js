import { create } from 'zustand';

export const useUserStore = create((set) => ({
  // Opciones visuales globales
  theme: 'dark',
  setTheme: (theme) => set({ theme }),

  // Metadatos de la sesión
  currentWeekView: 1,
  setCurrentWeekView: (week) => set({ currentWeekView: week }),
  
  clearStore: () => set({ currentWeekView: 1 })
}));

