/**
 * Service for analyzing food images with Gemini AI
 */

/**
 * Analyze a food image using Gemini AI
 * @param {string} imageBase64 - Base64 encoded image
 * @returns {Promise<Object>} - Analyzed food data
 */
export async function analyzeFoodImage(imageBase64) {
  try {
    const response = await fetch('/api/analyze-food', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ imageBase64 }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Error al analizar la imagen');
    }

    const data = await response.json();
    
    // Validate response structure
    if (!data.name || typeof data.calories !== 'number') {
      throw new Error('Respuesta inválida del servidor');
    }

    return {
      name: data.name,
      cal: Math.round(data.calories),
      p: Math.round(data.protein || 0),
      c: Math.round(data.carbs || 0),
      f: Math.round(data.fat || 0),
    };
  } catch (error) {
    console.error('Error analyzing food image:', error);
    throw error;
  }
}

/**
 * Convert image file to base64
 * @param {File} file - Image file
 * @returns {Promise<string>} - Base64 encoded image
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
