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

## Follow-up — 2026-06-15T08:50:10Z

# Teamwork Project Prompt — Draft

> Status: Launched
> Goal: Craft prompt → get user approval → delegate to teamwork_preview

**Descripción del Proyecto:** Arreglar el guardado de "Platos", crear un modal de "Mis Platos" para visualizarlos, y permitir la edición libre y sobreescritura de cualquier alimento global.

Working directory: `C:\Users\faborjas\OneDrive - Indra\Documentos\Proyectos personales\titan-coach`

## Requirements

### R1. Guardado y Modal de "Mis Platos"
El equipo debe investigar y arreglar la lógica de guardado de los Platos (`userRecipes` / `RecipeBuilderModal`) ya que actualmente no se guardan en la base de datos al crearlos. 
Además, se debe crear un botón "Mis Platos" en la página principal de Nutrición. Al pulsarlo, debe abrir un Modal independiente donde se liste de forma atractiva todos los platos guardados por el usuario, permitiendo añadirlos al diario con un solo clic.

### R2. Edición Global de Alimentos
Se debe añadir un mecanismo en la UI (por ejemplo, un icono de lápiz) en los resultados de búsqueda de la sección "Alimentos de la Comunidad". Al interactuar con él, se abre un formulario para modificar los macros o el nombre del alimento. Al guardar, el alimento se sobrescribe en la colección global `community_foods`, reflejando los cambios para todos los usuarios. No habrá restricciones de roles ni permisos.

## Acceptance Criteria

### Platos Guardados
- [ ] Crear un plato lo guarda correctamente en la colección de Firebase del usuario.
- [ ] Existe un botón "Mis Platos" que abre un modal con la lista de platos guardados.
- [ ] Seleccionar un plato desde el modal lo añade correctamente al diario de ese día.

### Edición Comunitaria
- [ ] Existe un botón/ícono de "Editar" junto a cada alimento de la comunidad en los resultados de búsqueda.
- [ ] Al guardar la edición, los datos se sobrescriben en Firestore y la UI refleja los nuevos macros para todos.
