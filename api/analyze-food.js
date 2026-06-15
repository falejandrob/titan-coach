import { GoogleGenerativeAI } from "@google/generative-ai";

// Permitted origins for CORS
const ALLOWED_ORIGINS = [
  'https://titan-coach.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
];

// Max image size in base64 (~5MB binary ≈ ~6.67MB in base64)
const MAX_BASE64_LENGTH = 7 * 1024 * 1024;

export default async function handler(req, res) {
  // 1. CORS Configuration
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    // Fallback to allow dev/prod flexibly
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // 2. Auth verification
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado. Se requiere token de autenticación.' });
  }

  // 3. Gemini API key verification
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY no está configurada en las variables de entorno.');
    return res.status(500).json({ error: 'Servicio de análisis no disponible en el servidor.' });
  }

  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No se proporcionó una imagen.' });
    }

    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return res.status(413).json({ error: 'La imagen es demasiado grande. Máximo 5MB.' });
    }

    // 4. Detect real MIME type
    let mimeType = 'image/jpeg';
    const mimeMatch = imageBase64.match(/^data:image\/(png|jpeg|jpg|webp);base64,/);
    if (mimeMatch) {
      const format = mimeMatch[1] === 'jpg' ? 'jpeg' : mimeMatch[1];
      mimeType = `image/${format}`;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    // 5. Generate content using Gemini
    const genAI = new GoogleGenerativeAI(apiKey);

    const prompt = `Analiza esta imagen de comida. Eres un nutricionista experto. 
    Estima el PESO TOTAL del plato en gramos y calcula los macronutrientes TOTALES para esa cantidad.
    Devuelve ESTRICTAMENTE un objeto JSON válido (sin bloques de código markdown, sin \`\`\`json) con estos campos exactos: 
    {
      "name": "Nombre corto del plato",
      "grams": 0,
      "calories": 0,
      "protein": 0,
      "carbs": 0,
      "fat": 0,
      "description": "Una descripción breve y apetitosa del plato (máximo 2 frases)",
      "healthTips": "Un consejo breve para hacer este plato más saludable (máximo 1 frase)"
    }
    Sé conservador con las estimaciones calóricas.`;

    const modelsToTry = [
      'gemini-3.5-flash',
      'gemini-3-flash',
      'gemini-3.1-flash-lite',
      'gemini-2.5-flash-lite',
      'gemma-4-31b',
      'gemma-4-26b'
    ];

    let text = null;
    let lastError = null;

    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent([
          prompt,
          {
            inlineData: {
              data: cleanBase64,
              mimeType,
            },
          },
        ]);
        const response = await result.response;
        text = response.text();
        if (text) {
          break;
        }
      } catch (err) {
        console.error(`Error with model ${modelName}:`, err);
        lastError = err;
      }
    }

    if (!text) {
      throw lastError || new Error('All models failed to generate content.');
    }

    // Clean markdown wrappers if any
    let jsonString = text.trim();
    if (jsonString.startsWith('```')) {
      jsonString = jsonString.replace(/^```json\s*/, '').replace(/```$/, '');
    }
    
    const jsonMatch = jsonString.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonString = jsonMatch[0];
    }

    const data = JSON.parse(jsonString);

    return res.status(200).json(data);

  } catch (error) {
    console.error('Gemini API Error:', error);
    return res.status(500).json({
      error: 'Error analizando la imagen con IA. Inténtalo de nuevo con otra foto.',
    });
  }
}
