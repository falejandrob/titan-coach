import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export function useGoogleFit() {
    const { currentUser } = useAuth();
    const [steps, setSteps] = useState(0);
    const [calories, setCalories] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function fetchFitData() {
            if (!currentUser) return;

            const token = localStorage.getItem('google_access_token');
            if (!token) {
                setLoading(false);
                return;
            }

            try {
                // Get start of today in ms
                const now = new Date();
                const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                const endOfDay = now.getTime();

                // Fetch Steps
                const stepsResponse = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        aggregateBy: [{ dataTypeName: "com.google.step_count.delta" }],
                        bucketByTime: { durationMillis: 86400000 }, // 1 day
                        startTimeMillis: startOfDay,
                        endTimeMillis: endOfDay
                    })
                });

                const stepsData = await stepsResponse.json();
                let totalSteps = 0;
                if (stepsData.bucket && stepsData.bucket.length > 0) {
                    for (const bucket of stepsData.bucket) {
                        for (const dataset of bucket.dataset) {
                            for (const point of dataset.point) {
                                for (const value of point.value) {
                                    totalSteps += value.intVal || 0;
                                }
                            }
                        }
                    }
                }
                setSteps(totalSteps);

                // Fetch Calories (Expended)
                const caloriesResponse = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        aggregateBy: [{ dataTypeName: "com.google.calories.expended" }],
                        bucketByTime: { durationMillis: 86400000 },
                        startTimeMillis: startOfDay,
                        endTimeMillis: endOfDay
                    })
                });

                const caloriesData = await caloriesResponse.json();
                let totalCalories = 0;
                if (caloriesData.bucket && caloriesData.bucket.length > 0) {
                    for (const bucket of caloriesData.bucket) {
                        for (const dataset of bucket.dataset) {
                            for (const point of dataset.point) {
                                for (const value of point.value) {
                                    totalCalories += value.fpVal || 0;
                                }
                            }
                        }
                    }
                }
                setCalories(Math.round(totalCalories));

            } catch (err) {
                console.error("Error fetching Google Fit data:", err);
                setError(err);
            } finally {
                setLoading(false);
            }
        }

        fetchFitData();
    }, [currentUser]);

    return { steps, calories, loading, error };
}
