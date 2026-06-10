import { doc, getDoc, setDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

export const nutritionRepository = {
  getDailyNutrition: async (userId, dateStr) => {
    if (!userId || !dateStr) throw new Error("Missing userId or dateStr");
    const docRef = doc(db, 'nutrition', `${userId}_${dateStr}`);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) return { foods: [], hydration: 0 };
    return docSnap.data();
  },

  saveDailyNutrition: async (userId, dateStr, foods, hydration) => {
    if (!userId || !dateStr) throw new Error("Missing userId or dateStr");
    const docRef = doc(db, 'nutrition', `${userId}_${dateStr}`);
    const data = {
      userId,
      date: dateStr,
      foods,
      hydration,
      lastUpdated: new Date().toISOString()
    };
    await setDoc(docRef, data);
    return data;
  },

  getWeeklyNutrition: async (userId, startDateStr, endDateStr) => {
    if (!userId || !startDateStr || !endDateStr) throw new Error("Missing required parameters");
    const q = query(
      collection(db, 'nutrition'),
      where('userId', '==', userId),
      where('date', '>=', startDateStr),
      where('date', '<=', endDateStr),
      orderBy('date', 'asc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => doc.data());
  }
};
