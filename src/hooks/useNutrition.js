import { useState, useEffect } from 'react';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { writeHydrationToGoogleFit, writeNutritionToGoogleFit } from '../services/googleFitService';

export function useNutrition(selectedDate = new Date()) {
    const { currentUser } = useAuth();
    const [consumedFoods, setConsumedFoods] = useState([]);
    const [hydrationGlasses, setHydrationGlasses] = useState(0);
    const [userMacros, setUserMacros] = useState({ calories: 2500, protein: 198, carbs: 148, fat: 66 });
    const [weeklyData, setWeeklyData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saveError, setSaveError] = useState(null);

    // Load data on mount or when selectedDate changes
    // We use the date string as dependency to avoid object reference issues
    const dateKey = selectedDate.toISOString().split('T')[0];

    useEffect(() => {
        async function fetchData() {
            if (!currentUser) return;

            console.log("Fetching nutrition data for:", dateKey); // Debug log
            setLoading(true);

            try {
                // 1. Load Daily Log (Always for TODAY to show current status in Daily View)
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

                // 3. Load Weekly Data based on selectedDate
                // Calculate start (Monday) and end (Sunday) of the week
                // Parse YYYY-MM-DD safely (add noon to avoid timezone shifts)
                const [year, month, dayOfMonth] = dateKey.split('-').map(Number);
                const current = new Date(year, month - 1, dayOfMonth, 12, 0, 0);
                const dayOfWeek = current.getDay();
                const diff = current.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // adjust when day is sunday

                const startOfWeek = new Date(current.setDate(diff));
                startOfWeek.setHours(0, 0, 0, 0);

                const endOfWeek = new Date(startOfWeek);
                endOfWeek.setDate(startOfWeek.getDate() + 6);
                endOfWeek.setHours(23, 59, 59, 999);

                const startStr = startOfWeek.toISOString().split('T')[0];
                const endStr = endOfWeek.toISOString().split('T')[0];

                const q = query(
                    collection(db, 'nutrition'),
                    where('userId', '==', currentUser.uid),
                    where('date', '>=', startStr),
                    where('date', '<=', endStr),
                    orderBy('date', 'asc')
                );

                const querySnapshot = await getDocs(q);

                // Initialize empty week structure to ensure all days are shown
                const weekDays = [];
                const tempDate = new Date(startOfWeek);
                for (let i = 0; i < 7; i++) {
                    weekDays.push({
                        date: tempDate.toISOString().split('T')[0],
                        day: tempDate.toLocaleDateString('es-ES', { weekday: 'short' }),
                        calorias: 0,
                        proteina: 0
                    });
                    tempDate.setDate(tempDate.getDate() + 1);
                }

                // Fill with actual data
                querySnapshot.docs.forEach(doc => {
                    const data = doc.data();
                    const dayIndex = weekDays.findIndex(d => d.date === data.date);

                    if (dayIndex !== -1) {
                        const dailyTotals = (data.foods || []).reduce((acc, food) => ({
                            cal: acc.cal + (Number(food.cal) || 0),
                            p: acc.p + (Number(food.p) || 0)
                        }), { cal: 0, p: 0 });

                        weekDays[dayIndex].calorias = Math.round(dailyTotals.cal);
                        weekDays[dayIndex].proteina = Math.round(dailyTotals.p);
                    }
                });

                setWeeklyData(weekDays);

            } catch (error) {
                console.error("❌ Error loading nutrition data:", error);
                if (error.code === 'permission-denied') {
                    console.error("❌ PERMISSION DENIED: Check Firestore Rules. Also, check if a composite index is required for this query (userId + date).");
                    setSaveError("Error de permisos. Verifica la configuración de Firestore.");
                } else if (error.code === 'failed-precondition') {
                    console.error("❌ FAILED PRECONDITION: Composite index required. Check Firebase Console for index creation link.");
                    setSaveError("Índice de base de datos faltante. Revisa la consola de Firebase.");
                } else {
                    setSaveError("Error cargando datos nutricionales. Verifica tu conexión.");
                }
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, [currentUser, dateKey]); // Re-run when dateKey changes (stable string)

    const [googleFitStatus, setGoogleFitStatus] = useState(null); // 'success', 'error', or null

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

    const addFood = async (food) => {
        const updatedFoods = [...consumedFoods, food];
        setConsumedFoods(updatedFoods);
        await saveData(updatedFoods, hydrationGlasses);

        // Sync to Google Fit
        setGoogleFitStatus(null);
        const success = await writeNutritionToGoogleFit(food);
        setGoogleFitStatus(success ? 'success' : 'error');

        // Clear status after 3 seconds
        setTimeout(() => setGoogleFitStatus(null), 3000);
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
            setGoogleFitStatus(null);
            const success = await writeHydrationToGoogleFit(litersToAdd);
            setGoogleFitStatus(success ? 'success' : 'error');

            // Clear status after 3 seconds
            setTimeout(() => setGoogleFitStatus(null), 3000);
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
        googleFitStatus, // Exposed
        addFood,
        removeFood,
        updateHydration
    };
}
