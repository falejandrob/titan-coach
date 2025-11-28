import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { writeHydrationToGoogleFit } from '../services/googleFitService';

export function useNutrition() {
    const { currentUser } = useAuth();
    const [consumedFoods, setConsumedFoods] = useState([]);
    const [hydrationGlasses, setHydrationGlasses] = useState(0);
    const [userMacros, setUserMacros] = useState({ calories: 2500, protein: 198, carbs: 148, fat: 66 });
    const [weeklyData, setWeeklyData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saveError, setSaveError] = useState(null);

    // Load data on mount
    useEffect(() => {
        async function fetchData() {
            if (!currentUser) return;
            setLoading(true);

            try {
                // 1. Load Daily Log
                const today = new Date().toISOString().split('T')[0];
                const docRef = doc(db, 'nutrition', `${currentUser.uid}_${today}`);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setConsumedFoods(data.foods || []);
                    setHydrationGlasses(data.hydration || 0);
                } else {
                    setConsumedFoods([]);
                    setHydrationGlasses(0);
                }

                // 2. Load User Macros
                const userDocRef = doc(db, 'users', currentUser.uid);
                const userDocSnap = await getDoc(userDocRef);
                if (userDocSnap.exists() && userDocSnap.data().macros) {
                    setUserMacros(userDocSnap.data().macros);
                }

                // 3. Load Real Weekly Data
                const sevenDaysAgo = new Date();
                sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                const dateString = sevenDaysAgo.toISOString().split('T')[0];

                const q = query(
                    collection(db, 'nutrition'),
                    where('userId', '==', currentUser.uid),
                    where('date', '>=', dateString),
                    orderBy('date', 'asc')
                );

                const querySnapshot = await getDocs(q);
                const realWeekData = querySnapshot.docs.map(doc => {
                    const data = doc.data();
                    const dayName = new Date(data.date).toLocaleDateString('es-ES', { weekday: 'short' });

                    // Calculate daily totals
                    const dailyTotals = (data.foods || []).reduce((acc, food) => ({
                        cal: acc.cal + (Number(food.cal) || 0),
                        p: acc.p + (Number(food.p) || 0)
                    }), { cal: 0, p: 0 });

                    return {
                        day: dayName,
                        calorias: Math.round(dailyTotals.cal),
                        proteina: Math.round(dailyTotals.p)
                    };
                });

                setWeeklyData(realWeekData);

            } catch (error) {
                console.error("Error loading nutrition data:", error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [currentUser]);

    // Save helper
    const saveData = async (newFoods, newHydration) => {
        if (!currentUser) return;
        setSaveError(null);
        try {
            const today = new Date().toISOString().split('T')[0];
            const docRef = doc(db, 'nutrition', `${currentUser.uid}_${today}`);
            await setDoc(docRef, {
                userId: currentUser.uid,
                date: today,
                foods: newFoods,
                hydration: newHydration,
                lastUpdated: new Date().toISOString()
            });
        } catch (error) {
            console.error("Error saving nutrition data:", error);
            setSaveError("No se pudieron guardar los datos. Verifica tu conexión.");
        }
    };

    const addFood = (food) => {
        const updatedFoods = [...consumedFoods, food];
        setConsumedFoods(updatedFoods);
        saveData(updatedFoods, hydrationGlasses);
    };

    const removeFood = (foodId) => {
        const updatedFoods = consumedFoods.filter(f => f.id !== foodId);
        setConsumedFoods(updatedFoods);
        saveData(updatedFoods, hydrationGlasses);
    };

    const updateHydration = async (glasses) => {
        const diff = glasses - hydrationGlasses;
        setHydrationGlasses(glasses);
        saveData(consumedFoods, glasses);

        // Sync to Google Fit if increasing
        if (diff > 0) {
            // Assuming 1 glass = 250ml = 0.25 liters
            const litersToAdd = diff * 0.25;
            await writeHydrationToGoogleFit(litersToAdd);
        }
    };

    // Calculate totals
    const totals = consumedFoods.reduce((acc, food) => ({
        cal: acc.cal + (Number(food.cal) || 0),
        p: acc.p + (Number(food.p) || 0),
        c: acc.c + (Number(food.c) || 0),
        f: acc.f + (Number(food.f) || 0)
    }), { cal: 0, p: 0, c: 0, f: 0 });

    return {
        consumedFoods,
        hydrationGlasses,
        userMacros,
        weeklyData,
        totals,
        loading,
        saveError,
        addFood,
        removeFood,
        updateHydration
    };
}
