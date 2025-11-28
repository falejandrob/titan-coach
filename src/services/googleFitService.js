
// Helper to get Google Access Token
const getAccessToken = () => localStorage.getItem('google_access_token');

/**
 * Creates a Hydration Data Source if it doesn't exist.
 * This is required before writing data.
 */
async function createHydrationDataSource() {
    const token = getAccessToken();
    if (!token) return null;

    const body = {
        "dataStreamName": "TitanCoachHydration",
        "type": "derived",
        "application": {
            "name": "TitanCoach"
        },
        "dataType": {
            "name": "com.google.hydration"
        },
        "device": {
            "manufacturer": "TitanCoach",
            "model": "Web",
            "type": "phone",
            "uid": "titan-coach-web-client",
            "version": "1.0"
        }
    };

    try {
        const response = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataSources', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            // It might already exist, which is fine, but let's check
             const errorData = await response.json();
             console.warn("Could not create data source (might exist):", errorData);
             // If it exists, we might need to find the ID.
             // For now, let's try to list them or construct the ID manually.
             // Google Fit often reuses the same ID structure.
             return null;
        }

        const data = await response.json();
        return data.dataStreamId;
    } catch (e) {
        console.error("Error creating data source:", e);
        return null;
    }
}

/**
 * Writes hydration data to Google Fit.
 * @param {number} liters - Amount of water in liters.
 * @param {number} timestamp - Time of intake in milliseconds.
 */
export async function writeHydrationToGoogleFit(liters, timestamp = Date.now()) {
    const token = getAccessToken();
    if (!token) return;

    // We need a valid Data Source ID.
    // Usually formatted as: raw:com.google.hydration:ProjectNumber:AppName:StreamName
    // For simplicity, we can try to use a generic one or list existing ones.
    // A reliable way is to list data sources for hydration.

    let dataSourceId = "raw:com.google.hydration:com.google.android.apps.fitness:user_input"; // Default Google Fit user input

    try {
         // Construct the dataset ID: startTime-endTime (nanoseconds)
        const startTime = (timestamp * 1000000).toString();
        const endTime = ((timestamp + 1000) * 1000000).toString(); // +1 second duration

        const datasetId = `${startTime}-${endTime}`;

        const body = {
            "minStartTimeNs": startTime,
            "maxEndTimeNs": endTime,
            "dataSourceId": dataSourceId,
            "point": [
                {
                    "startTimeNanos": startTime,
                    "endTimeNanos": endTime,
                    "dataTypeName": "com.google.hydration",
                    "value": [
                        { "fpVal": liters }
                    ]
                }
            ]
        };

        const response = await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${dataSourceId}/datasets/${datasetId}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const err = await response.json();
            console.error("Error writing hydration to Google Fit:", err);
            // If it fails, it might be because the data source doesn't accept writes or we need to create our own.
            // Let's try creating our own if this fails.
            const myDataSourceId = await createHydrationDataSource();
            if (myDataSourceId) {
                 // Retry with our own source
                 body.dataSourceId = myDataSourceId;
                 const retryResponse = await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${myDataSourceId}/datasets/${datasetId}`, {
                    method: 'PATCH',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(body)
                 });
                 if (!retryResponse.ok) {
                     console.error("Retry failed:", await retryResponse.json());
                 }
            }
        }
    } catch (e) {
        console.error("Exception writing hydration:", e);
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
