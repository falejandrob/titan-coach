
// Helper to get Google Access Token
const getAccessToken = () => localStorage.getItem('google_access_token');

/**
 * Helper to find or create a data source.
 */
async function getOrCreateDataSource(body) {
    const token = getAccessToken();
    if (!token) return null;

    // 1. Try to create
    try {
        const response = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataSources', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (response.ok) {
            const data = await response.json();
            return data.dataStreamId;
        }

        // 2. If conflict (409) or other error, try to find existing
        if (response.status === 409) {
            // List all data sources and find the matching one
            const listResponse = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataSources', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const listData = await listResponse.json();

            const match = listData.dataSource.find(ds =>
                ds.dataStreamName === body.dataStreamName &&
                ds.dataType.name === body.dataType.name &&
                ds.application?.name === body.application?.name
            );

            if (match) return match.dataStreamId;
        }

        console.warn("Could not create or find data source:", await response.json());
        return null;

    } catch (e) {
        console.error("Error in getOrCreateDataSource:", e);
        return null;
    }
}

/**
 * Creates a Hydration Data Source if it doesn't exist.
 */
async function createHydrationDataSource() {
    const body = {
        "dataStreamName": "TitanCoachHydration",
        "type": "derived",
        "application": { "name": "TitanCoach" },
        "dataType": { "name": "com.google.hydration" },
        "device": { "manufacturer": "TitanCoach", "model": "Web", "type": "phone", "uid": "titan-coach-web-client", "version": "1.0" }
    };
    return await getOrCreateDataSource(body);
}

/**
 * Writes hydration data to Google Fit.
 */
export async function writeHydrationToGoogleFit(liters, timestamp = Date.now()) {
    const token = getAccessToken();
    if (!token) return;

    try {
        // 1. Get the correct Data Source ID (Custom one is preferred for writing)
        const dataSourceId = await createHydrationDataSource();
        if (!dataSourceId) {
            console.error("Failed to get Hydration Data Source ID");
            return;
        }

        // Construct the dataset ID: startTime-endTime (nanoseconds)
        const startTime = (timestamp * 1000000).toString();
        const endTime = ((timestamp + 1000) * 1000000).toString(); // +1 second duration

        const body = {
            "minStartTimeNs": startTime,
            "maxEndTimeNs": endTime,
            "dataSourceId": dataSourceId,
            "point": [{
                "startTimeNanos": startTime,
                "endTimeNanos": endTime,
                "dataTypeName": "com.google.hydration",
                "value": [{ "fpVal": liters }]
            }]
        };

        const response = await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${dataSourceId}/datasets/${startTime}-${endTime}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            console.error("Error writing hydration:", await response.json());
        }
    } catch (e) {
        console.error("Exception writing hydration:", e);
    }
}

/**
 * Writes Nutrition (Calories & Macros) to Google Fit.
 */
export async function writeNutritionToGoogleFit(foodItem, timestamp = Date.now()) {
    const token = getAccessToken();
    if (!token) return;

    try {
        const startTime = (timestamp * 1000000).toString();
        const endTime = ((timestamp + 1000) * 1000000).toString();

        // Nutrition requires a specific data source structure usually, but we can try generic
        // For simplicity, we'll try to use the generic user_input for nutrition if available, or create one.
        // Actually, creating a dedicated one is safer for Nutrition.

        const dataSourceId = "raw:com.google.nutrition:com.google.android.apps.fitness:user_input";

        const body = {
            "minStartTimeNs": startTime,
            "maxEndTimeNs": endTime,
            "dataSourceId": dataSourceId,
            "point": [{
                "startTimeNanos": startTime,
                "endTimeNanos": endTime,
                "dataTypeName": "com.google.nutrition",
                "value": [
                    {
                        "mapVal": [
                            { "key": "calories", "value": { "fpVal": Number(foodItem.cal) } },
                            { "key": "protein", "value": { "fpVal": Number(foodItem.p) } },
                            { "key": "fat.total", "value": { "fpVal": Number(foodItem.f) } },
                            { "key": "carbs.total", "value": { "fpVal": Number(foodItem.c) } }
                        ]
                    },
                    { "intVal": 3 } // MealType: 3 = Lunch/Dinner/etc. (Generic)
                ]
            }]
        };

        // Note: Nutrition item name is not easily passed in the point value structure without custom fields.
        // We focus on macros.

        await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${dataSourceId}/datasets/${startTime}-${endTime}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

    } catch (e) {
        console.error("Error writing nutrition:", e);
    }
}

/**
 * Writes Workout (Activity) to Google Fit.
 */
export async function writeWorkoutToGoogleFit(activityName, durationSeconds, timestamp = Date.now()) {
    const token = getAccessToken();
    if (!token) return;

    try {
        const startTime = ((timestamp - (durationSeconds * 1000)) * 1000000).toString();
        const endTime = (timestamp * 1000000).toString();

        // 7 = Walking, 8 = Running, 50 = Weightlifting (Strength Training)
        // Defaulting to Strength Training for this app
        const activityId = 50;

        const dataSourceId = "raw:com.google.activity.segment:com.google.android.apps.fitness:user_input";

        const body = {
            "minStartTimeNs": startTime,
            "maxEndTimeNs": endTime,
            "dataSourceId": dataSourceId,
            "point": [{
                "startTimeNanos": startTime,
                "endTimeNanos": endTime,
                "dataTypeName": "com.google.activity.segment",
                "value": [{ "intVal": activityId }]
            }]
        };

        await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${dataSourceId}/datasets/${startTime}-${endTime}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

    } catch (e) {
        console.error("Error writing workout:", e);
    }
}

export async function fetchGoogleFitData(startTime, endTime) {
    const token = getAccessToken();
    if (!token) return { steps: 0, calories: 0 };

    try {
        const response = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                aggregateBy: [
                    { dataTypeName: "com.google.step_count.delta" },
                    { dataTypeName: "com.google.calories.expended" }
                ],
                bucketByTime: { durationMillis: endTime - startTime },
                startTimeMillis: startTime,
                endTimeMillis: endTime
            })
        });

        if (!response.ok) {
            throw new Error(`Google Fit API Error: ${response.statusText}`);
        }

        const data = await response.json();
        let steps = 0;
        let calories = 0;

        if (data.bucket && data.bucket.length > 0) {
            for (const bucket of data.bucket) {
                for (const dataset of bucket.dataset) {
                    if (dataset.dataSourceId.includes('step_count')) {
                        for (const point of dataset.point) {
                            for (const value of point.value) {
                                steps += value.intVal || 0;
                            }
                        }
                    }
                    if (dataset.dataSourceId.includes('calories')) {
                        for (const point of dataset.point) {
                            for (const value of point.value) {
                                calories += value.fpVal || 0;
                            }
                        }
                    }
                }
            }
        }

        return { steps, calories: Math.round(calories) };

    } catch (error) {
        console.error("Error fetching Google Fit stats:", error);
        return { steps: 0, calories: 0 };
    }
}
