import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { userRepository } from '../services/firestore/userRepository';
const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [hasPlan, setHasPlan] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      return await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);

      // Map Firebase error codes to user-friendly messages
      const errorMessages = {
        'auth/popup-blocked': 'El popup fue bloqueado. Permite popups para este sitio.',
        'auth/popup-closed-by-user': 'Login cancelado.',
        'auth/unauthorized-domain': 'Dominio no autorizado. Configura Firebase correctamente.',
        'auth/network-request-failed': 'Error de conexión. Verifica tu internet.',
        'auth/cancelled-popup-request': 'Login cancelado.'
      };

      throw new Error(errorMessages[error?.code] || error.message || 'Error desconocido');
    }
  }

  function logout() {
    // Clear Google Fit tokens on logout
    localStorage.removeItem('google_access_token');
    localStorage.removeItem('google_token_expiry');
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        setCurrentUser(user);

        if (user) {
          // Verificar si el usuario ya tiene un plan
          const userProfile = await userRepository.getUserProfile(user.uid);
          if (userProfile && userProfile.hasPlan) {
            setHasPlan(true);
          } else {
            setHasPlan(false);
          }
        } else {
          setHasPlan(false);
        }
      } catch (error) {
        console.error("Error checking user plan:", error);
        setHasPlan(false);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    hasPlan,
    setHasPlan, // Exponemos esto para actualizarlo tras el onboarding
    loginWithGoogle,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
