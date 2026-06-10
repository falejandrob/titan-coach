# Plan de Pruebas: Titan Coach v2.0

Este documento define el plan integral de pruebas para asegurar que la reescritura masiva de Titan Coach (v2.0) sea estable, rápida y ofrezca la experiencia OLED Bento Grid prometida.

## 1. Alcance
Validar todas las rutas (Login, Onboarding, Dashboard, Nutrition, Profile), la persistencia en Firebase (vía React Query), el estado global (Zustand) y la integración de IA/Google Fit.

## 2. Entornos de Prueba
- **Navegadores**: Chrome (Desktop/Mobile), Safari (iOS), Firefox.
- **Resoluciones**: Móvil (375px), Tablet (768px), Desktop (1024px+).
- **Red**: 4G Fast (para probar latencia de Firebase/React Query), Offline (para probar manejo de errores).

---

## 3. Casos de Prueba por Funcionalidad

### 3.1. Autenticación y Rutas Protegidas
| ID | Descripción | Acción | Resultado Esperado | Estado |
|---|---|---|---|---|
| AUTH-01 | Login exitoso | Clic en "Continuar con Google". | Redirección a Onboarding (nuevo) o Dashboard (existente). | ⬜ |
| AUTH-02 | Rutas protegidas sin sesión | Visitar `/dashboard` sin estar logueado. | Redirección forzada a `/login`. | ⬜ |
| AUTH-03 | Redirección Onboarding | Visitar `/dashboard` sin tener `hasPlan` en true. | Redirección forzada a `/onboarding`. | ⬜ |
| AUTH-04 | Cerrar sesión | Clic en "Cerrar sesión" en Sidebar/Nav. | Limpieza de caché (QueryClient) y redirección a `/login`. | ⬜ |

### 3.2. Flujo de Onboarding
| ID | Descripción | Acción | Resultado Esperado | Estado |
|---|---|---|---|---|
| ONB-01 | Navegación entre pasos | Completar pasos y usar botones "Atrás"/"Continuar". | La barra de progreso avanza, animaciones fluidas, los datos no se pierden. | ⬜ |
| ONB-02 | Generación de Plan (Bug Fix) | En el paso 4, clic en "Generar Mi Plan". | Muestra spinner en botón. Redirige a `/dashboard` sin atorarse. El plan se guarda en Firestore con `hasPlan: true`. | ⬜ |
| ONB-03 | Recálculo de macros | Comprobar los macros generados en Dashboard. | Si es "Perder Grasa", el déficit se aplicó correctamente. | ⬜ |

### 3.3. Dashboard y Plan de Entrenamiento (Zustand + React Query)
| ID | Descripción | Acción | Resultado Esperado | Estado |
|---|---|---|---|---|
| DB-01 | Carga inicial (Caché) | Navegar a `/dashboard`. | Datos cargan (spinner breve si es primera vez). Zustand guarda estado global. | ⬜ |
| DB-02 | Cambio de semana | Clic en flechas de semana. | Actualiza la vista de rutinas. El límite respeta la semana 1 y 10. | ⬜ |
| DB-03 | Desplegar día de rutina | Clic en un día activo. | Framer Motion expande los ejercicios suavemente. | ⬜ |
| DB-04 | Marcar ejercicio | Clic en un ejercicio para marcar completado. | Check verde aparece, porcentaje de progreso semanal aumenta en tiempo real (Mutación optimista). | ⬜ |

### 3.4. Nutrición e Inteligencia Artificial (Gemini)
| ID | Descripción | Acción | Resultado Esperado | Estado |
|---|---|---|---|---|
| NUT-01 | Cambio de vistas | Alternar entre "Diario" e "Historial". | Cambio instantáneo sin recarga. | ⬜ |
| NUT-02 | Ingreso Manual | Clic "Entrada Manual", llenar datos y "Guardar". | Alimento se añade a la lista inferior. Los anillos de macros y Kcal se actualizan en vivo. | ⬜ |
| NUT-03 | Escaneo IA (Cámara/Archivo) | Subir foto de comida. | Spinner "Analizando". Los campos se autocompletan con los datos inferidos por Gemini API. | ⬜ |
| NUT-04 | Borrado de alimento | Clic en icono de papelera en la lista diaria. | El alimento desaparece y los macros restan sus valores inmediatamente. | ⬜ |

### 3.5. Perfil y Sincronización (Google Fit)
| ID | Descripción | Acción | Resultado Esperado | Estado |
|---|---|---|---|---|
| PROF-01 | Editar Perfil | Clic en "Editar", cambiar peso y "Guardar". | Los macros se recalculan. Notificación de éxito. | ⬜ |
| PROF-02 | Progreso Semanal | Revisar el widget del pastel (PieChart). | Muestra exactamente el mismo % que el Dashboard. | ⬜ |
| PROF-03 | Hidratación | Clic en "Registrar Vaso". | El estado de hidratación sube, animando los "vasos". | ⬜ |
| PROF-04 | Zona de Peligro | "Reiniciar Onboarding". | Muestra Modal OLED de confirmación. Al aceptar, borra Firestore y devuelve a `/onboarding`. | ⬜ |

---

## 4. UI/UX y Sistema de Diseño (OLED Bento)
- [ ] Verificar que el fondo de la página sea negro puro `#000000` (`bg-black`).
- [ ] Verificar que los bordes de `BentoCard` sean sutiles (`border-white/10`) y el difuminado funcione en Safari (`-webkit-backdrop-filter`).
- [ ] Comprobar que en móviles la navegación inferior flota correctamente (`pb-safe`) y no se solapa con el "home indicator" de iOS.
- [ ] Confirmar que al hacer clic en los botones (ej. "Atrás", "Continuar"), haya una sutil respuesta de `framer-motion` (`scale: 0.98`).

### 3.6. Sistema Híbrido de Entrenamientos y Sobrecarga Progresiva (v3.3.0)
| ID | Descripción | Acción | Resultado Esperado | Estado |
|---|---|---|---|---|
| WRK-01 | Cancelar entrenamiento activo | Clic en "Cancelar" y confirmar. | Limpia el entrenamiento activo en Firestore sin guardarlo en el historial. Vuelve a la pantalla principal. | ✅ |
| WRK-02 | Iniciar Plan de 10 Semanas | Clic en "Empezar Plan de 10 Semanas". | Guarda `activeProgram` en Firestore. Muestra el panel con progreso 0%, semana 1, día 1 y la primera sesión (Push A). | ✅ |
| WRK-03 | Iniciar entrenamiento de plan | Clic en "Iniciar Día X". | Carga la sesión del plan con los ejercicios predefinidos y series pre-completadas con sobrecarga si corresponde. | ✅ |
| WRK-04 | Sobrecarga Progresiva (Completo) | Completar todas las series de un ejercicio, guardar, e iniciar otra sesión. | El peso de la nueva sesión se incrementa automáticamente en `+2.5kg` para ese ejercicio. | ✅ |
| WRK-05 | Sobrecarga Progresiva (Incompleto) | Dejar alguna serie sin completar, guardar, e iniciar otra sesión. | El peso del ejercicio en la nueva sesión se mantiene igual al anterior (sin incremento). | ✅ |
| WRK-06 | Calendario de Entrenamientos | Registrar entrenamientos y hacer clic en fechas. | Los días entrenados muestran indicador azul. Clicar en un día muestra el desglose exacto (series/peso/reps) en la barra lateral. | ✅ |
| WRK-07 | Avance del Plan de 10 Semanas | Finalizar entrenamiento del plan. | Incrementa el día de 1 a 4. Si el día era 4, incrementa la semana. En la semana 10, día 4, el plan finaliza y limpia el estado. | ✅ |

---

## 4. UI/UX y Sistema de Diseño (OLED Bento)
- [x] Verificar que el fondo de la página sea negro puro `#000000` (`bg-black`).
- [x] Verificar que los bordes de `BentoCard` sean sutiles (`border-white/10`) y el difuminado funcione en Safari (`-webkit-backdrop-filter`).
- [x] Comprobar que en móviles la navegación inferior flota correctamente (`pb-safe`) y no se solapa con el "home indicator" de iOS.
- [x] Confirmar que al hacer clic en los botones (ej. "Atrás", "Continuar"), haya una sutil respuesta de `framer-motion` (`scale: 0.98`).

## 5. Criterios de Éxito
1. Ninguna página arroja errores al refrescar directamente el navegador (`F5`).
2. Las peticiones a Firebase disminuyen un 40% debido a `staleTime: 10 min` en TanStack Query.
3. El despliegue de Vercel está completamente en verde (sin errores de dependencias de `lucide-react` ni sintaxis residual).
4. Pruebas unitarias de progresión de cargas aprobadas al 100% (`npx vitest run`).