import { collection, doc, getDocs, setDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';

export const communityFoodRepository = {
  /**
   * Fetch all community foods. Since the list will be relatively small initially,
   * we fetch all and cache them in React Query to do client-side filtering.
   */
  getAllCommunityFoods: async () => {
    const q = query(collection(db, 'community_foods'), orderBy('name'));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  /**
   * Save a food to the global community database
   * @param {Object} foodData { name, cal, p, c, f, createdBy }
   */
  addCommunityFood: async (foodData) => {
    const newRef = doc(collection(db, 'community_foods'));
    const payload = {
      ...foodData,
      brand: 'Comunidad',
      createdAt: new Date().toISOString()
    };
    await setDoc(newRef, payload);
    return { id: newRef.id, ...payload };
  }
};
