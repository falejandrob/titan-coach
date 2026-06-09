import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

export const userRepository = {
  getUserProfile: async (userId) => {
    if (!userId) throw new Error("No user ID provided");
    const docRef = doc(db, 'users', userId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return null;
    return docSnap.data();
  },

  createUserProfile: async (userId, data) => {
    const docRef = doc(db, 'users', userId);
    await setDoc(docRef, {
      ...data,
      createdAt: new Date().toISOString()
    });
    return data;
  },

  updateUserProfile: async (userId, data) => {
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, {
      ...data,
      updatedAt: new Date().toISOString()
    });
    return data;
  }
};
