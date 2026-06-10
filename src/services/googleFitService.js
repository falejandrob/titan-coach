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

    const tryInit = () => {
        if (window.google && window.google.accounts && window.google.accounts.oauth2) {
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
            return true;
        }
        return false;
    };

    // Try immediate init
    if (tryInit()) {
        return;
    }

    // If not available, wait for script to load
    console.warn("⚠️ Google Identity Services script no cargado aún. Esperando...");
    let attempts = 0;
    const maxAttempts = 20; // 10 seconds max
    
    const interval = setInterval(() => {
        attempts++;
        if (tryInit()) {
            clearInterval(interval);
        } else if (attempts >= maxAttempts) {
            clearInterval(interval);
            console.error("❌ Google Identity Services script no se pudo cargar después de 10 segundos");
        }
    }, 500);
}

/**
 * Retrieves a valid access token, refreshing if necessary.
 * @param {boolean} interactive - If true, triggers the Google login popup if token is missing/expired.
 */
export async function getValidToken(interactive = true) {
    // 1. Check in-memory or local storage
    let token = accessToken || localStorage.getItem('google_access_token');
    const expiry = localStorage.getItem('google_token_expiry');

    // 2. If valid, return it
    if (token && expiry && Date.now() < Number(expiry) - 60000) { // Refresh 1 min before expiry
        return token;
    }

    // If not interactive, we shouldn't pop up the auth window automatically
    if (!interactive) {
        throw new Error("silent_auth_required");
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

const MEAL_TYPE_LOOKUP = {
    breakfast: 1,
    desayuno: 1,
    almuerzo: 2,
    lunch: 2,
    comida: 2,
    dinner: 3,
    cena: 3,
    snack: 4,
    merienda: 4
};

function sanitizeFloat(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

function resolveMealType(foodItem) {
    const rawType = foodItem?.mealType;

    if (typeof rawType === 'number' && rawType >= 0 && rawType <= 5) {
        return rawType;
    }

    if (typeof rawType === 'string') {
        const normalized = rawType.toLowerCase();
        if (MEAL_TYPE_LOOKUP[normalized]) {
            return MEAL_TYPE_LOOKUP[normalized];
        }
    }

    return 3; // Default to dinner to match previous behavior
}

/**
 * Writes Nutrition (Calories & Macros) to Google Fit.
 */
export async function writeNutritionToGoogleFit(foodItem, timestamp = Date.now()) {
    try {
        const token = await getValidToken();
        
        // Use milliseconds converted to nanoseconds
        const startTimeNs = (timestamp * 1000000).toString();
        const endTimeNs = ((timestamp + 1000) * 1000000).toString(); // +1 second
        
        const dataSourceId = await createNutritionDataSource();
        if (!dataSourceId) {
            console.error("❌ Failed to get Nutrition Data Source ID");
            return false;
        }

        // Google Fit nutrition format - correct field order and keys
        const mealType = resolveMealType(foodItem);
        const mealName = foodItem?.name || foodItem?.displayName || 'Comida registrada';

        // Build nutrients map with Google Fit's expected keys
        const nutrientsMap = [];
        
        const calories = sanitizeFloat(foodItem?.cal ?? foodItem?.calories);
        const protein = sanitizeFloat(foodItem?.p ?? foodItem?.protein);
        const fat = sanitizeFloat(foodItem?.f ?? foodItem?.fat);
        const carbs = sanitizeFloat(foodItem?.c ?? foodItem?.carbs);

        // Only add non-zero values to avoid API rejection
        if (calories > 0) {
            nutrientsMap.push({ "key": "calories", "value": { "fpVal": calories } });
        }
        if (protein > 0) {
            nutrientsMap.push({ "key": "protein", "value": { "fpVal": protein } });
        }
        if (fat > 0) {
            nutrientsMap.push({ "key": "fat.total", "value": { "fpVal": fat } });
        }
        if (carbs > 0) {
            nutrientsMap.push({ "key": "carbs.total", "value": { "fpVal": carbs } });
        }

        const body = {
            "minStartTimeNs": startTimeNs,
            "maxEndTimeNs": endTimeNs,
            "dataSourceId": dataSourceId,
            "point": [{
                "startTimeNanos": startTimeNs,
                "endTimeNanos": endTimeNs,
                "dataTypeName": "com.google.nutrition",
                "value": [
                    { "mapVal": nutrientsMap },
                    { "intVal": mealType },
                    { "strVal": mealName }
                ]
            }]
        };

        console.log("📤 Sending nutrition to Google Fit:", JSON.stringify(body, null, 2));

        const url = `https://www.googleapis.com/fitness/v1/users/me/dataSources/${encodeURIComponent(dataSourceId)}/datasets/${startTimeNs}-${endTimeNs}`;
        
        const response = await fetch(url, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const rawError = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(rawError);
            } catch (parseErr) {
                console.warn("Failed to parse Google Fit error payload", parseErr);
                errorData = { raw: rawError };
            }

            console.error(`❌ Error writing nutrition (${response.status}):`, errorData);
            console.error("Request body:", JSON.stringify(body, null, 2));
            return false;
        }
        
        const responseData = await response.json();
        console.log("✅ Nutrición guardada en Google Fit:", mealName, responseData);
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

export async function fetchGoogleFitData(startTime, endTime, interactive = false) {
    try {
        const token = await getValidToken(interactive);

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

/**
 * Fetches nutrition data from Google Fit for a given time range.
 * Returns total calories and macros consumed.
 */
export async function fetchNutritionData(startTime, endTime, interactive = false) {
    try {
        const token = await getValidToken(interactive);

        const response = await fetch('https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                aggregateBy: [
                    { dataTypeName: "com.google.nutrition" }
                ],
                bucketByTime: { durationMillis: endTime - startTime },
                startTimeMillis: startTime,
                endTimeMillis: endTime
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error("❌ Error fetching nutrition:", response.status, errorText);
            throw new Error(`Google Fit API Error: ${response.statusText}`);
        }

        const data = await response.json();
        console.log("📥 Raw nutrition data from Google Fit:", JSON.stringify(data, null, 2));
        
        let totalCalories = 0;
        let totalProtein = 0;
        let totalFat = 0;
        let totalCarbs = 0;

        if (data.bucket && data.bucket.length > 0) {
            for (const bucket of data.bucket) {
                for (const dataset of bucket.dataset) {
                    for (const point of dataset.point) {
                        // Nutrition data has mapVal as first value
                        const mapVal = point.value?.[0]?.mapVal;
                        if (mapVal) {
                            for (const entry of mapVal) {
                                const key = entry.key;
                                const val = entry.value?.fpVal || 0;
                                
                                if (key === 'calories') totalCalories += val;
                                if (key === 'protein') totalProtein += val;
                                if (key === 'fat.total') totalFat += val;
                                if (key === 'carbs.total') totalCarbs += val;
                            }
                        }
                    }
                }
            }
        }

        return {
            calories: Math.round(totalCalories),
            protein: Math.round(totalProtein),
            fat: Math.round(totalFat),
            carbs: Math.round(totalCarbs)
        };

    } catch (error) {
        console.error("Error fetching nutrition data:", error);
        return { calories: 0, protein: 0, fat: 0, carbs: 0 };
    }
}
