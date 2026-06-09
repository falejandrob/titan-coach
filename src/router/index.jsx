import { createBrowserRouter, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../features/auth/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import NutritionPage from '../pages/NutritionPage';
import ProfilePage from '../pages/ProfilePage';
import OnboardingForm from '../features/onboarding/OnboardingForm';
import AppLayout from '../components/layout/AppLayout';

// Componente para rutas protegidas adaptado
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
    element: <LoginPage />
  },
  {
    path: '/onboarding',
    element: (
      <ProtectedRoute>
        <OnboardingForm />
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
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'nutrition', element: <NutritionPage /> },
      { path: 'profile', element: <ProfilePage /> },
    ]
  },
  {
    path: '*',
    element: <Navigate to="/dashboard" replace />
  }
]);
