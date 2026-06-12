import { doc, setDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export const nutritionRepository = {
  getDailyFoods: async (userId, date) => {
    if (!userId) throw new Error("Missing userId");
    if (!date) throw new Error("Missing date");
    
    const q = query(
      collection(db, 'food_logs'),
      where('userId', '==', userId),
      where('date', '==', date)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));
  },

  addFoodLog: async (userId, food) => {
    if (!userId) throw new Error("Missing userId");
    const randomId = Math.random().toString(36).substr(2, 9);
    const docId = `${userId}_${Date.now()}_${randomId}`;
    const docRef = doc(db, 'food_logs', docId);
    
    const payload = {
      ...food,
      userId,
      timestamp: new Date().toISOString()
    };
    
    await setDoc(docRef, payload);
    return { id: docId, ...payload };
  },

  deleteFoodLog: async (userId, foodId) => {
    if (!userId) throw new Error("Missing userId");
    if (!foodId) throw new Error("Missing foodId");
    
    const docRef = doc(db, 'food_logs', foodId);
    await deleteDoc(docRef);
    return foodId;
  },

  updateFoodLog: async (userId, foodId, foodData) => {
    if (!userId) throw new Error("Missing userId");
    if (!foodId) throw new Error("Missing foodId");
    
    const docRef = doc(db, 'food_logs', foodId);
    await setDoc(docRef, foodData, { merge: true });
    return { id: foodId, ...foodData };
  }
};
