import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchGoogleFitData } from '../services/googleFitService';

export function useGoogleFit() {
    const { currentUser } = useAuth();
    const [steps, setSteps] = useState(0);
    const [calories, setCalories] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let mounted = true;

        async function getData() {
            if (!currentUser) {
                if (mounted) setLoading(false);
                return;
            }

            try {
                const now = new Date();
                const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                const endOfDay = now.getTime();

                const { steps: totalSteps, calories: totalCalories } = await fetchGoogleFitData(startOfDay, endOfDay);

                if (mounted) {
                    setSteps(totalSteps);
                    setCalories(totalCalories);
                }
            } catch (err) {
                console.error("Error in useGoogleFit:", err);
                if (mounted) setError(err);
            } finally {
                if (mounted) setLoading(false);
            }
        }

        getData();

        return () => {
            mounted = false;
        };
    }, [currentUser]);

    return { steps, calories, loading, error };
}
