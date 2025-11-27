/* eslint-env node */
import { GoogleGenerativeAI } from "@google/generative-ai";

// Inicializamos Gemini con la clave que estará en Vercel (Variables de Entorno)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export default async function handler(req, res) {
  // 1. Configuración de CORS (Para que tu web pueda llamar a este servidor)
  // En desarrollo permitimos todo (*). En producción Vercel lo maneja bien.
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  // Manejo de la solicitud "OPTIONS" (Pre-vuelo del navegador)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Solo aceptamos peticiones POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { imageBase64 } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No image provided' });
    }

    // 2. Limpieza de la imagen
    const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    // 3. Preparar el modelo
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

    // 4. Llamar a Gemini
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: cleanBase64,
          mimeType: "image/jpeg",
        },
      },
    ]);

    const response = await result.response;
    const text = response.text();

    // 5. Limpieza y validación de la respuesta (A veces la IA devuelve texto extra)
    // Buscamos dónde empieza '{' y dónde termina '}'
    let jsonString = text;
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      jsonString = jsonMatch[0];
    }

    const data = JSON.parse(jsonString);

    // Devolvemos el JSON limpio a tu frontend
    return res.status(200).json(data);

  } catch (error) {
    console.error('Gemini API Error:', error);
    return res.status(500).json({
      error: 'Error analizando la imagen',
      details: error.message
    });
  }
}