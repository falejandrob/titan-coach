# Proyecto: Titan Coach v2.0

Eres el agente de desarrollo oficial de este repositorio. Lee y memoriza estas reglas antes de ejecutar cualquier comando. El proyecto ha sufrido una reescritura total ("Extreme Overhaul") hacia una arquitectura escalable, rápida y con un diseño estricto.

## 🛠️ Stack Tecnológico Actual (v2.0)

*   **Framework UI:** React 19 + Vite (Rolldown).
*   **Enrutamiento:** React Router v7 (Data API, `createBrowserRouter` en `src/router/index.jsx`).
*   **Estado de Servidor / Data Fetching:** TanStack Query v5 (`@tanstack/react-query`). **NUNCA** hagas llamadas directas a Firestore desde los componentes. Usa siempre los Custom Hooks en `src/store/queries/`.
*   **Estado Global / UI:** Zustand (`src/store/useUserStore.js`).
*   **Estilos y UI:** Tailwind CSS v4 + Framer Motion. Diseño estrictamente basado en "OLED Bento Grid".
*   **Backend/DB:** Firebase 12.6.0 (Auth con Google y Firestore NoSQL).
*   **IA Integrada:** Google Gemini (para análisis de macros a partir de fotos en `/api/analyze-food.js`).

## 📂 Nueva Arquitectura de Carpetas (Feature-Sliced Design simplificado)

*   `/src/features`: Lógica de negocio agrupada por dominio (ej. `auth/`, `onboarding/`). Contiene sus propias vistas y utilidades específicas.
*   `/src/pages`: Vistas ensambladoras principales (`DashboardPage.jsx`, `NutritionPage.jsx`). Estas vistas consumen los hooks de React Query.
*   `/src/components/ui`: Componentes primitivos, estúpidos y reutilizables (`Button.jsx`, `BentoCard.jsx`). Todos deben tener soporte nativo para el modo OLED y animaciones ligeras.
*   `/src/components/layout`: Componentes de estructura global (`AppLayout.jsx`).
*   `/src/services`: Servicios externos aislados (`firestore/`, `googleFitService.js`).
*   `/src/store`: Gestión de estado. `useUserStore.js` para Zustand y la carpeta `queries/` para TanStack Query.
*   `/src/providers`: Envoltorios de contexto globales (`AppProviders.jsx`, `queryClient.js`).

## ⚠️ Reglas Intocables (CRÍTICAS)

1.  **FLUJO DE DATOS ESTRICTO:** El frontend nunca habla directamente con la base de datos. 
    *   *Componente* -> llama a *Custom Hook de React Query* (`useUserProfile`, `useUpdateUser`) -> llama al *Repository* (`userRepository.js`) -> llama a *Firebase*.
2.  **DISEÑO OLED BENTO GRID:** El fondo del `body` siempre es `#000000` puro. Las tarjetas deben usar el componente `<BentoCard>` que aplica `backdrop-filter`, fondos traslúcidos blancos (`rgba(255, 255, 255, 0.03)`) y bordes muy sutiles.
3.  **ANIMACIONES CON FRAMER MOTION:** Para interactividad (hover, tap, transiciones de layout), usa `<motion.div>` o `<motion.button>`. Evita animaciones CSS complejas que reinventen la rueda.
4.  **CERO CONTEXT API (SALVO AUTH):** No uses `createContext` para el estado de la aplicación. Usa Zustand para variables globales síncronas de la interfaz, y TanStack Query para los datos asíncronos del usuario. El único Contexto permitido es `AuthContext.jsx` para la sesión de Firebase.