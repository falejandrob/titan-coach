# Original User Request

## Initial Request — 2026-06-14T18:21:53+02:00

# Teamwork Project Prompt

**Descripción del Proyecto:** Reestructurar la lógica y UI de creación/búsqueda de alimentos para normalizar la base de datos a 100g y añadir un "fallback" multimodelo a la IA.

Working directory: `C:\Users\faborjas\OneDrive - Indra\Documentos\Proyectos personales\titan-coach`

## Requirements

### R1. Base de Datos y Normalización
- Todos los alimentos agregados a la base de datos deben registrarse obligatoriamente bajo una métrica fija de 100g.
- El campo de la cantidad (100g) debe ser estrictamente de solo lectura (no editable) al crear el alimento, para asegurar la consistencia del catálogo.

### R2. Interfaz (UI) y Experiencia de Usuario (UX)
- **Buscador y Desplegable:** Al buscar un alimento, el dropdown de resultados debe mostrar una separación clara entre dos categorías visuales: "Alimentos de la Comunidad" y "Alimentos Oficiales".
- **Opción de Añadir:** Si el usuario llega al final de la lista de resultados en el buscador, debe aparecer un botón/opción para "Añadir nuevo alimento a la base de datos".
- **Inputs Numéricos:** En los inputs de macronutrientes (Kcal, P, G, C), el sufijo de la unidad debe aparecer de forma estática a la derecha dentro del propio input (ej: "0 kcal", "0 g") mientras el usuario escribe.

### R3. Lógica de Negocio (Registro vs. Creación)
- Botón "Ingreso Manual": Este botón servirá *exclusivamente* para registrar un alimento consumido en el diario del día. No debe guardar nada en la base de datos general ni pública.
- Creación en BD: La *única* vía para añadir un alimento a la base de datos global de la comunidad es a través del botón al final de los resultados de búsqueda (R2).

### R4. Fallback Multimodelo en Escáner IA (`api/analyze-food.js`)
- Implementar un flujo `try/catch` para capturar errores de cuota (429) o límites en la API.
- La jerarquía de fallback estricta debe ser: `Gemini 3.5 Flash` -> `Gemini 3 Flash` -> `Gemini 3.1 Flash Lite` -> `Gemini 2.5 Flash Lite` -> `Gemma 4 31B` -> `Gemma 4 26B`.

## Acceptance Criteria

### UI & Base de Datos
- [ ] En la creación de alimentos a la BD, el campo gramos bloqueado en `100` y de solo lectura.
- [ ] Los inputs muestran la unidad `g` o `kcal` de forma integrada y limpia.
- [ ] El buscador divide explícitamente "Alimentos de la Comunidad" de los "Oficiales".
- [ ] Existe un botón al final del dropdown del buscador para crear el alimento.
- [ ] El "Ingreso Manual" del diario NO guarda en `community_foods`.

### Fallback IA
- [ ] `api/analyze-food.js` intenta iterativamente los modelos de la lista estricta proporcionada si el anterior falla.
