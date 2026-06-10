import { useState, useMemo } from 'react';
import { useDailyNutrition, useWeeklyNutrition, useSaveNutrition } from '../store/queries/nutritionQueries';
import { useUserProfile } from '../store/queries/userQueries';
import { useAuth } from '../context/AuthContext';
import { writeHydrationToGoogleFit, writeNutritionToGoogleFit } from '../services/googleFitService';

export function useNutrition(selectedDate = new Date()) {
    const { currentUser } = useAuth();
    
    // 1. Setup dates
    const dateKey = selectedDate.toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];
    
    // Calculate week range based on selectedDate
    // Use useMemo for stable startOfWeek instance across renders
    const { startOfWeek, startStr, endStr } = useMemo(() => {
        const [year, month, dayOfMonth] = dateKey.split('-').map(Number);
        const current = new Date(year, month - 1, dayOfMonth, 12, 0, 0);
        const dayOfWeek = current.getDay();
        const diff = current.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        
        const start = new Date(current.setDate(diff));
        start.setHours(0, 0, 0, 0);
        
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        
        return {
            startOfWeek: start,
            startStr: start.toISOString().split('T')[0],
            endStr: end.toISOString().split('T')[0]
        };
    }, [dateKey]);

    // 2. Queries
    const { data: userProfile, isLoading: userLoading } = useUserProfile();
    const { data: dailyData, isLoading: dailyLoading, error: dailyError } = useDailyNutrition(today);
    const { data: weeklyRawData, isLoading: weeklyLoading } = useWeeklyNutrition(startStr, endStr);
    
    // 3. Mutations
    const saveNutrition = useSaveNutrition();

    const [googleFitStatus, setGoogleFitStatus] = useState(null);

    // Derived states
    const consumedFoods = dailyData?.foods || [];
    const hydrationGlasses = dailyData?.hydration || 0;
    const userMacros = userProfile?.macros || { calories: 2500, protein: 198, carbs: 148, fat: 66 };
    const loading = userLoading || dailyLoading || weeklyLoading;
    const saveError = dailyError ? "Error de permisos o base de datos" : (saveNutrition.isError ? "Error al guardar" : null);

    // Process weekly data
    const weeklyData = useMemo(() => {
        if (!weeklyRawData) return [];
        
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

        weeklyRawData.forEach(data => {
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
        return weekDays;
    }, [weeklyRawData, startOfWeek]);

    // Actions
    const addFood = async (food) => {
        const updatedFoods = [...consumedFoods, food];
        saveNutrition.mutate({ dateStr: today, foods: updatedFoods, hydration: hydrationGlasses });

        setGoogleFitStatus(null);
        const success = await writeNutritionToGoogleFit(food);
        setGoogleFitStatus(success ? 'success' : 'error');
        setTimeout(() => setGoogleFitStatus(null), 3000);
    };

    const removeFood = (foodId) => {
        const updatedFoods = consumedFoods.filter(f => f.id !== foodId);
        saveNutrition.mutate({ dateStr: today, foods: updatedFoods, hydration: hydrationGlasses });
    };

    const updateHydration = async (glasses) => {
        const diff = glasses - hydrationGlasses;
        saveNutrition.mutate({ dateStr: today, foods: consumedFoods, hydration: glasses });

        if (diff > 0) {
            const litersToAdd = diff * 0.25;
            setGoogleFitStatus(null);
            const success = await writeHydrationToGoogleFit(litersToAdd);
            setGoogleFitStatus(success ? 'success' : 'error');
            setTimeout(() => setGoogleFitStatus(null), 3000);
        }
    };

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
