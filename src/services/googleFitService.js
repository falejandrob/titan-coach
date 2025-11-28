// Google Identity Services (GIS) Client
let tokenClient;
let accessToken = null;

// Scopes required for the app
const SCOPES = [
    'https://www.googleapis.com/auth/fitness.activity.read',
    'https://www.googleapis.com/auth/fitness.body.read',
    'https://www.googleapis.com/auth/fitness.body.write', // Added for weight/body data
    'https://www.googleapis.com/auth/fitness.nutrition.read',
    'https://www.googleapis.com/auth/fitness.nutrition.write',
    'https://www.googleapis.com/auth/fitness.activity.write'
].join(' ');

/**
 * Initialize the GIS Token Client.
 * Should be called once when the app loads (e.g., in main.jsx or App.jsx).
 */
export function initGoogleFitClient() {
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
        console.error("❌ VITE_GOOGLE_CLIENT_ID no está configurado en .env");
        return;
    }

    if (window.google && window.google.accounts) {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
            scope: SCOPES,
            callback: (tokenResponse) => {
                if (tokenResponse && tokenResponse.access_token) {
                    accessToken = tokenResponse.access_token;
                    const expiresIn = tokenResponse.expires_in;
                    const expiryTime = Date.now() + (expiresIn * 1000);
                    localStorage.setItem('google_access_token', accessToken);
                    localStorage.setItem('google_token_expiry', expiryTime);
                    console.log("✅ Google Fit Token Acquired");
                } else if (tokenResponse.error) {
                    console.error("❌ Error obteniendo token:", tokenResponse.error);
                }
            },
        });
        console.log("✅ Google Fit Client inicializado correctamente");
    } else {
        // Script might not be loaded yet (async defer). This is fine, getValidToken will retry.
        console.warn("⚠️ Google Identity Services script no cargado aún. Se reintentará al solicitar token.");
    }
}

/**
 * Retrieves a valid access token, refreshing if necessary.
 */
export async function getValidToken() {
    // 1. Check in-memory or local storage
    let token = accessToken || localStorage.getItem('google_access_token');
    const expiry = localStorage.getItem('google_token_expiry');

    // 2. If valid, return it
    if (token && expiry && Date.now() < Number(expiry) - 60000) { // Refresh 1 min before expiry
        return token;
    }

    // 3. If expired or missing, request a new one
    return new Promise((resolve, reject) => {
        if (!tokenClient) {
            // Try to init if missing (e.g. page reload)
            initGoogleFitClient();
            if (!tokenClient) {
                reject(new Error("❌ Google Fit Client no inicializado. Verifica VITE_GOOGLE_CLIENT_ID en .env"));
                return;
            }
        }

        // Request token (triggers popup if first time, silent if consented)
        // We override the callback for this specific request to resolve the promise
        tokenClient.callback = (tokenResponse) => {
            if (tokenResponse.error) {
                console.error("❌ Error solicitando token:", tokenResponse.error);
                reject(new Error(tokenResponse.error));
            } else {
                accessToken = tokenResponse.access_token;
                const expiresIn = tokenResponse.expires_in;
                const expiryTime = Date.now() + (expiresIn * 1000);
                localStorage.setItem('google_access_token', accessToken);
                localStorage.setItem('google_token_expiry', expiryTime);
                resolve(accessToken);
            }
        };

        // Request token. prompt: '' attempts silent refresh if possible.
        try {
            tokenClient.requestAccessToken({ prompt: '' });
        } catch (error) {
            console.error("❌ Error al solicitar token:", error);
            reject(error);
        }
    });
}

/**
 * Helper to find or create a data source.
 */
async function getOrCreateDataSource(body) {
    try {
        const token = await getValidToken();

        // 1. List existing data sources first to avoid 409 Conflict logs
        const listResponse = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataSources', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (listResponse.ok) {
            const listData = await listResponse.json();
            // Find match based on Stream Name and Data Type
            const match = listData.dataSource?.find(ds =>
                ds.dataStreamName === body.dataStreamName &&
                ds.dataType.name === body.dataType.name &&
                ds.type === body.type // Ensure type matches (raw vs derived)
            );
            if (match) {
                return match.dataStreamId;
            }
        }

        // 2. If not found, create it
        const response = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataSources', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (response.ok) {
            const data = await response.json();
            return data.dataStreamId;
        }

        console.warn("Failed to create data source:", await response.json());
        return null;

    } catch (e) {
        console.error("Error in getOrCreateDataSource:", e);
        return null;
    }
}

/**
 * Creates a Hydration Data Source (RAW).
 */
async function createHydrationDataSource() {
    const body = {
        "dataStreamName": "TitanCoachHydration_v2", // Versioned to avoid conflict with old derived sources
        "type": "raw",
        "application": { "name": "TitanCoach" },
        "dataType": { "name": "com.google.hydration" },
        "device": { "manufacturer": "TitanCoach", "model": "Web", "type": "phone", "uid": "titan-coach-web-client", "version": "1.0" }
    };
    return await getOrCreateDataSource(body);
}

/**
 * Creates a Nutrition Data Source (RAW).
 */
async function createNutritionDataSource() {
    const body = {
        "dataStreamName": "TitanCoachNutrition_v2", // Versioned
        "type": "raw",
        "application": { "name": "TitanCoach" },
        "dataType": { "name": "com.google.nutrition" },
        "device": { "manufacturer": "TitanCoach", "model": "Web", "type": "phone", "uid": "titan-coach-web-client", "version": "1.0" }
    };
    return await getOrCreateDataSource(body);
}

/**
 * Creates an Activity Data Source (RAW).
 */
async function createActivityDataSource() {
    const body = {
        "dataStreamName": "TitanCoachActivity_v2", // Versioned
        "type": "raw",
        "application": { "name": "TitanCoach" },
        "dataType": { "name": "com.google.activity.segment" },
        "device": { "manufacturer": "TitanCoach", "model": "Web", "type": "phone", "uid": "titan-coach-web-client", "version": "1.0" }
    };
    return await getOrCreateDataSource(body);
}

/**
 * Writes hydration data to Google Fit.
 */
export async function writeHydrationToGoogleFit(liters, timestamp = Date.now()) {
    try {
        const token = await getValidToken();
        const dataSourceId = await createHydrationDataSource();
        if (!dataSourceId) {
            console.error("❌ Failed to get Hydration Data Source ID");
            return false;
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
            const errorData = await response.json();
            console.error("❌ Error writing hydration:", errorData);
            return false;
        }
        console.log("✅ Hidratación guardada en Google Fit");
        return true;
    } catch (e) {
        console.error("❌ Exception writing hydration:", e);
        return false;
    }
}

/**
 * Writes Nutrition (Calories & Macros) to Google Fit.
 */
export async function writeNutritionToGoogleFit(foodItem, timestamp = Date.now()) {
    try {
        const token = await getValidToken();
        const startTime = (timestamp * 1000000).toString();
        const endTime = ((timestamp + 1000) * 1000000).toString();

        const dataSourceId = await createNutritionDataSource();
        if (!dataSourceId) {
            console.error("❌ Failed to get Nutrition Data Source ID");
            return false;
        }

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
                            { "key": "calories", "value": { "fpVal": Number(foodItem.cal) || 0 } },
                            { "key": "protein", "value": { "fpVal": Number(foodItem.p) || 0 } },
                            { "key": "fat.total", "value": { "fpVal": Number(foodItem.f) || 0 } },
                            { "key": "carbs.total", "value": { "fpVal": Number(foodItem.c) || 0 } }
                        ]
                    },
                    { "intVal": 3 } // MealType: 3 = Lunch/Dinner/etc. (Generic)
                ]
            }]
        };

        const response = await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${dataSourceId}/datasets/${startTime}-${endTime}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("❌ Error writing nutrition:", errorData);
            return false;
        }
        console.log("✅ Nutrición guardada en Google Fit:", foodItem.name);
        return true;

    } catch (e) {
        console.error("❌ Error writing nutrition:", e);
        return false;
    }
}

/**
 * Writes Workout (Activity) to Google Fit.
 */
export async function writeWorkoutToGoogleFit(activityName, durationSeconds, timestamp = Date.now()) {
    try {
        const token = await getValidToken();
        const startTime = ((timestamp - (durationSeconds * 1000)) * 1000000).toString();
        const endTime = (timestamp * 1000000).toString();

        // 7 = Walking, 8 = Running, 50 = Weightlifting (Strength Training)
        // Defaulting to Strength Training for this app
        const activityId = 50;

        const dataSourceId = await createActivityDataSource();
        if (!dataSourceId) {
            console.error("❌ Failed to get Activity Data Source ID");
            return false;
        }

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

        const response = await fetch(`https://www.googleapis.com/fitness/v1/users/me/dataSources/${dataSourceId}/datasets/${startTime}-${endTime}`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("❌ Error writing workout:", errorData);
            return false;
        }
        console.log("✅ Workout guardado en Google Fit:", activityName);
        return true;
    } catch (e) {
        console.error("❌ Error writing workout:", e);
        return false;
    }
}

export async function fetchGoogleFitData(startTime, endTime) {
    try {
        const token = await getValidToken();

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
