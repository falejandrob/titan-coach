import { doc, setDoc, updateDoc, deleteField, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

export const activityRepository = {
  saveWeightHistory: async (userId, weight) => {
    if (!userId) throw new Error("Missing userId");
    const timestamp = new Date().toISOString();
    const randomSuffix = Math.random().toString(36).substr(2, 9);
    const docRef = doc(db, 'weight_history', `${userId}_${Date.now()}_${randomSuffix}`);
    const payload = {
      userId,
      date: timestamp,
      weight: Number(weight),
      timestamp
    };
    await setDoc(docRef, payload);
    return payload;
  },

  deleteUserCollectionDocs: async (userId, collectionName) => {
    if (!userId || !collectionName) throw new Error("Missing userId or collectionName");
    const q = query(collection(db, collectionName), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const deletePromises = snapshot.docs.map(docSnap => deleteDoc(docSnap.ref));
    await Promise.all(deletePromises);
  },

  resetUserPlan: async (userId) => {
    if (!userId) throw new Error("Missing userId");
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, {
      plan: deleteField(),
      macros: deleteField(),
      hasPlan: false,
      startDate: deleteField(),
      currentWeek: 1,
      currentDay: 1
    });
  },

  resetUserOnboarding: async (userId) => {
    if (!userId) throw new Error("Missing userId");
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, {
      plan: deleteField(),
      profile: deleteField(),
      macros: deleteField(),
      hasPlan: false,
      startDate: deleteField(),
      currentWeek: 1,
      currentDay: 1
    });
    await activityRepository.deleteUserCollectionDocs(userId, 'nutrition');
    await activityRepository.deleteUserCollectionDocs(userId, 'activity');
  }
};
