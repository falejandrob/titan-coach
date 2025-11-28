import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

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
    // Scopes for reading activity (steps, calories)
    provider.addScope('https://www.googleapis.com/auth/fitness.activity.read');
    // Scope for reading body data (weight)
    provider.addScope('https://www.googleapis.com/auth/fitness.body.read');
    // Scopes for Nutrition (Read & Write for water sync)
    provider.addScope('https://www.googleapis.com/auth/fitness.nutrition.read');
    provider.addScope('https://www.googleapis.com/auth/fitness.nutrition.write');
    // Scope for Activity Write (Workouts)
    provider.addScope('https://www.googleapis.com/auth/fitness.activity.write');

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken;
      if (token) {
        localStorage.setItem('google_access_token', token);
      }
      return result;
    } catch (error) {
      console.error('Login error:', error);
      if (error.code === 'auth/popup-blocked') {
        throw new Error('El popup fue bloqueado. Por favor, permite los popups para este sitio.');
      } else if (error.code === 'auth/popup-closed-by-user') {
        throw new Error('Login cancelado.');
      } else if (error.code === 'auth/unauthorized-domain') {
        throw new Error('Dominio no autorizado. Configura Firebase correctamente.');
      } else if (error.code === 'auth/network-request-failed') {
        throw new Error('Error de conexión. Verifica tu internet.');
      }
      throw error;
    }
  }

  function logout() {
    localStorage.removeItem('google_access_token');
    return signOut(auth);
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        setCurrentUser(user);

        if (user) {
          // Verificar si el usuario ya tiene un plan
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists() && userDoc.data().hasPlan) {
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
