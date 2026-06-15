import { doc, getDoc, setDoc, collection, query, where, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

export const recipeRepository = {
  /**
   * Retrieves all saved recipes/meals for a user
   */
  getUserRecipes: async (userId) => {
    if (!userId) throw new Error("Missing userId");
    const q = query(collection(db, 'recipes'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  /**
   * Saves a new recipe/meal
   * @param {string} userId
   * @param {Object} recipeData - { name, ingredients, cal, p, c, f }
   */
  saveRecipe: async (userId, recipeData) => {
    if (!userId) throw new Error("Missing userId");
    if (!recipeData) throw new Error("Missing recipeData");
    if (!recipeData.name) throw new Error("Recipe name is required");
    const recipeId = `${userId}_${Date.now()}`;
    const ref = doc(db, 'recipes', recipeId);
    
    const payload = {
      userId,
      ...recipeData,
      createdAt: new Date().toISOString()
    };
    
    await setDoc(ref, payload);
    return { id: recipeId, ...payload };
  },

  /**
   * Updates an existing recipe/meal
   * @param {string} userId
   * @param {string} recipeId
   * @param {Object} recipeData - { name, ingredients, cal, p, c, f }
   */
  updateRecipe: async (userId, recipeId, recipeData) => {
    if (!userId) throw new Error("Missing userId");
    if (!recipeId) throw new Error("Missing recipeId");
    if (!recipeData) throw new Error("Missing recipeData");
    if (!recipeData.name) throw new Error("Recipe name is required");
    
    const ref = doc(db, 'recipes', recipeId);
    
    // Verify ownership
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data().userId !== userId) {
      throw new Error("Unauthorized or recipe not found");
    }

    const payload = {
      ...recipeData,
      updatedAt: new Date().toISOString()
    };
    
    await setDoc(ref, payload, { merge: true });
    return { id: recipeId, ...payload };
  },

  /**
   * Deletes a recipe
   */
  deleteRecipe: async (userId, recipeId) => {
    if (!userId) throw new Error("Missing userId");
    const ref = doc(db, 'recipes', recipeId);
    
    // Verify ownership before deleting
    const snap = await getDoc(ref);
    if (snap.exists() && snap.data().userId === userId) {
      await deleteDoc(ref);
    }
  }
};
