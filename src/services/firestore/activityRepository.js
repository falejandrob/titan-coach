import { doc, setDoc, updateDoc, deleteField, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

export const activityRepository = {
  saveActiveWorkout: async (userId, workout) => {
    if (!userId) throw new Error("Missing userId");
    const docRef = doc(db, 'users', userId);
    await updateDoc(docRef, { activeWorkout: workout });
    return workout;
  },

  completeWorkout: async (userId, workout) => {
    if (!userId) throw new Error("Missing userId");
    
    // 1. Add to workouts_history
    const randomSuffix = Math.random().toString(36).substr(2, 9);
    const historyRef = doc(db, 'workouts_history', `${userId}_${Date.now()}_${randomSuffix}`);
    const payload = {
      ...workout,
      userId,
      timestamp: new Date().toISOString()
    };
    await setDoc(historyRef, payload);

    // 2. Clear activeWorkout from user profile
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { activeWorkout: null });

    return payload;
  },

  getWorkoutHistory: async (userId) => {
    if (!userId) throw new Error("Missing userId");
    const q = query(
      collection(db, 'workouts_history'),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(docSnap => docSnap.data())
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  },
  
  getWeightHistory: async (userId) => {
    if (!userId) throw new Error("Missing userId");
    const q = query(
      collection(db, 'weight_history'),
      where('userId', '==', userId)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map(docSnap => docSnap.data())
      .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
  },
  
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
    await activityRepository.deleteUserCollectionDocs(userId, 'workouts_history');
    await activityRepository.deleteUserCollectionDocs(userId, 'weight_history');
  }
};
