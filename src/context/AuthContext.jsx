import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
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
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      return await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login error:', error);

      // Popup blockers (mostly on mobile Safari) break signInWithPopup. Fallback to redirect.
      if (error?.code === 'auth/popup-blocked' || error?.code === 'auth/operation-not-supported-in-this-environment') {
        console.warn('Popup blocked, falling back to redirect login flow');
        return signInWithRedirect(auth, provider);
      }

      if (error?.code === 'auth/popup-closed-by-user') {
        throw new Error('Login cancelado.');
      }
      if (error?.code === 'auth/unauthorized-domain') {
        throw new Error('Dominio no autorizado. Configura Firebase correctamente.');
      }
      if (error?.code === 'auth/network-request-failed') {
        throw new Error('Error de conexión. Verifica tu internet.');
      }

      throw error;
    }
  }

  function logout() {
    // localStorage.removeItem('google_access_token'); // Managed by service now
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
