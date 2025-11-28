import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LayoutDashboard, Utensils, User, LogOut } from 'lucide-react';

// Pages & Components
import OnboardingForm from './features/onboarding/OnboardingForm';
import DashboardPage from './pages/DashboardPage';
import NutritionPage from './pages/NutritionPage';
import ProfilePage from './pages/ProfilePage';

// Componente para rutas protegidas
function PrivateRoute({ children }) {
  const { currentUser, loading, hasPlan } = useAuth();
  const location = useLocation();

  if (loading) return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">Cargando...</div>;

  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  // Si el usuario no tiene plan y no está en onboarding, redirigir a onboarding
  if (!hasPlan && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" />;
  }

  // Si el usuario tiene plan y trata de ir a onboarding, redirigir a dashboard
  if (hasPlan && location.pathname === '/onboarding') {
    return <Navigate to="/dashboard" />;
  }

  return children;
}

// Layout principal con navegación móvil
function AppLayout({ children }) {
  const { logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', icon: <LayoutDashboard size={24} />, label: 'Plan' },
    { path: '/nutrition', icon: <Utensils size={24} />, label: 'Nutrición' },
    { path: '/profile', icon: <User size={24} />, label: 'Perfil' },
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white pb-20 md:pb-0 md:pl-64">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 glass fixed inset-y-0 left-0 border-r border-gray-700/50">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
            TITAN COACH
          </h1>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${location.pathname === item.path
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
            >
              {item.icon}
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-700">
          <button
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 w-full text-left text-red-400 hover:bg-gray-700 rounded-lg transition"
          >
            <LogOut size={24} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 glass border-t border-gray-700/50 flex justify-around items-center p-3 z-50 backdrop-blur-xl">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex flex-col items-center gap-1 ${location.pathname === item.path ? 'text-blue-400' : 'text-gray-500'
              }`}
          >
            {item.icon}
            <span className="text-xs">{item.label}</span>
          </Link>
        ))}
        <button onClick={logout} className="flex flex-col items-center gap-1 text-red-400">
          <LogOut size={24} />
          <span className="text-xs">Salir</span>
        </button>
      </nav>

      {/* Main Content */}
      <main className="min-h-screen">
        {children}
      </main>
    </div>
  );
}

function LoginPage() {
  const { loginWithGoogle, currentUser, loading, hasPlan } = useAuth();
  const [error, setError] = React.useState('');
  const [loggingIn, setLoggingIn] = React.useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Cargando...</div>
      </div>
    );
  }

  if (currentUser) {
    return <Navigate to={hasPlan ? "/dashboard" : "/onboarding"} />;
  }

  const handleLogin = async () => {
    if (loggingIn) return;
    
    try {
      setError('');
      setLoggingIn(true);
      await loginWithGoogle();
    } catch (err) {
      console.error("Login failed:", err);
      setError(err.message || 'No se pudo iniciar sesión. Verifica tu conexión o intenta más tarde.');
      setLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 text-center">
      <div className="mb-8">
        <h1 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-emerald-500 mb-2">
          TITAN COACH
        </h1>
        <p className="text-gray-400 text-lg">Tu transformación empieza hoy.</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 rounded-lg text-red-400 text-sm max-w-md">
          {error}
        </div>
      )}

      <button
        onClick={handleLogin}
        disabled={loggingIn}
        className={`flex items-center gap-3 bg-white text-gray-900 px-8 py-4 rounded-full font-bold text-lg shadow-lg transition transform ${
          loggingIn 
            ? 'opacity-50 cursor-not-allowed' 
            : 'hover:bg-gray-100 hover:scale-105'
        }`}
      >
        <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6" alt="Google" />
        {loggingIn ? 'Iniciando sesión...' : 'Continuar con Google'}
      </button>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route path="/onboarding" element={
            <PrivateRoute>
              <OnboardingForm />
            </PrivateRoute>
          } />

          <Route path="/dashboard" element={
            <PrivateRoute>
              <AppLayout>
                <DashboardPage />
              </AppLayout>
            </PrivateRoute>
          } />

          <Route path="/nutrition" element={
            <PrivateRoute>
              <AppLayout>
                <NutritionPage />
              </AppLayout>
            </PrivateRoute>
          } />

          <Route path="/profile" element={
            <PrivateRoute>
              <AppLayout>
                <ProfilePage />
              </AppLayout>
            </PrivateRoute>
          } />

          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
