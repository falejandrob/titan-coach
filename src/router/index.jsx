import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../components/layout/AppLayout';

// 🚀 Code-splitting: Cargamos las vistas de forma diferida (lazy load)
// Esto divide el gran archivo de 1.16MB en chunks más pequeños por página.
const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const NutritionPage = lazy(() => import('../pages/NutritionPage'));
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const OnboardingForm = lazy(() => import('../features/onboarding/OnboardingForm'));

// Componente para manejar el estado de carga de las vistas lazy
function SuspenseWrapper({ children }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    }>
      {children}
    </Suspense>
  );
}

// Componente para rutas protegidas
function ProtectedRoute({ children }) {
  const { currentUser, loading, hasPlan } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  const isOnboarding = window.location.pathname === '/onboarding';
  if (!hasPlan && !isOnboarding) return <Navigate to="/onboarding" replace />;
  if (hasPlan && isOnboarding) return <Navigate to="/dashboard" replace />;

  return children;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <SuspenseWrapper>
        <LoginPage />
      </SuspenseWrapper>
    )
  },
  {
    path: '/onboarding',
    element: (
      <ProtectedRoute>
        <SuspenseWrapper>
          <OnboardingForm />
        </SuspenseWrapper>
      </ProtectedRoute>
    )
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { 
        path: 'dashboard', 
        element: (
          <SuspenseWrapper>
            <DashboardPage />
          </SuspenseWrapper>
        )
      },
      { 
        path: 'nutrition', 
        element: (
          <SuspenseWrapper>
            <NutritionPage />
          </SuspenseWrapper>
        )
      },
      { 
        path: 'profile', 
        element: (
          <SuspenseWrapper>
            <ProfilePage />
          </SuspenseWrapper>
        )
      },
    ]
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />
  }
]);
