import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

export function useNutrition() {
    const { currentUser } = useAuth();
    const [consumedFoods, setConsumedFoods] = useState([]);
    const [hydrationGlasses, setHydrationGlasses] = useState(0);
    const [userMacros, setUserMacros] = useState({ calories: 2500, protein: 198, carbs: 148, fat: 66 });
    const [weeklyData, setWeeklyData] = useState([]);
    const [loading, setLoading] = useState(true);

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

                // 3. Generate Mock Weekly Data (Can be replaced with real aggregation later)
                const weekData = [];
                for (let i = 6; i >= 0; i--) {
                    const date = new Date();
                    date.setDate(date.getDate() - i);
                    const dayName = date.toLocaleDateString('es-ES', { weekday: 'short' });
                    weekData.push({
                        day: dayName,
                        calorias: Math.floor(Math.random() * 500) + 1800,
                        proteina: Math.floor(Math.random() * 50) + 150,
                    });
                }
                setWeeklyData(weekData);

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

    const updateHydration = (glasses) => {
        setHydrationGlasses(glasses);
        saveData(consumedFoods, glasses);
    };

    // Calculate totals
    const totals = consumedFoods.reduce((acc, food) => ({
        cal: acc.cal + food.cal,
        p: acc.p + food.p,
        c: acc.c + food.c,
        f: acc.f + food.f
    }), { cal: 0, p: 0, c: 0, f: 0 });

    return {
        consumedFoods,
        hydrationGlasses,
        userMacros,
        weeklyData,
        totals,
        loading,
        addFood,
        removeFood,
        updateHydration
    };
}
