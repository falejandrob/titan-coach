/* eslint-env node */
import { GoogleGenerativeAI } from "@google/generative-ai";

// Dominios permitidos para CORS
const ALLOWED_ORIGINS = [
  'https://titan-coach.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
];

// Tamaño máximo de imagen en base64 (~5MB binario ≈ ~6.67MB en base64)
const MAX_BASE64_LENGTH = 7 * 1024 * 1024;

export default async function handler(req, res) {
  // 1. Configuración de CORS restrictivo
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Manejo de la solicitud "OPTIONS" (Pre-vuelo del navegador)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Solo aceptamos peticiones POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // 2. Verificar autenticación — requiere un token de Firebase en el header Authorization
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado. Se requiere token de autenticación.' });
  }

  // 3. Verificar que la API key de Gemini está configurada
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY no está configurada en las variables de entorno.');
    return res.status(500).json({ error: 'Servicio de análisis no disponible.' });
  }

  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No se proporcionó una imagen.' });
    }

    // 4. Validar tamaño de imagen (prevenir DoS)
    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return res.status(413).json({ error: 'La imagen es demasiado grande. Máximo 5MB.' });
    }

    // 5. Detectar MIME type real desde el prefijo data URI
    let mimeType = 'image/jpeg'; // fallback
    const mimeMatch = imageBase64.match(/^data:image\/(png|jpeg|jpg|webp);base64,/);
    if (mimeMatch) {
      const format = mimeMatch[1] === 'jpg' ? 'jpeg' : mimeMatch[1];
      mimeType = `image/${format}`;
    }

    // 6. Limpieza de la imagen (quitar prefijo data URI)
    const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    // 7. Preparar el modelo
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `Analiza esta imagen de comida. Eres un nutricionista experto. 
    Devuelve ESTRICTAMENTE un objeto JSON válido (sin bloques de código markdown) con estos campos exactos: 
    {
      "name": "Nombre corto del plato",
      "calories": 0,
      "protein": 0,
      "carbs": 0,
      "fat": 0,
      "description": "Una descripción breve y apetitosa del plato (máximo 2 frases)",
      "healthTips": "Un consejo breve para hacer este plato más saludable o destacar sus beneficios (máximo 1 frase)"
    }
    Sé conservador con las estimaciones calóricas.`;

    // 8. Llamar a Gemini con el MIME type correcto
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
    const text = response.text();

    // 9. Limpieza y validación de la respuesta
    let jsonString = text;
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      jsonString = jsonMatch[0];
    }

    const data = JSON.parse(jsonString);

    // Devolvemos el JSON limpio al frontend
    return res.status(200).json(data);

  } catch (error) {
    console.error('Gemini API Error:', error);
    // No exponer detalles internos del error al cliente
    return res.status(500).json({
      error: 'Error analizando la imagen. Inténtalo de nuevo.',
    });
  }
}