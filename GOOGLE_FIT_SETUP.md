# 🔧 Configuración de Google Fit API

## ⚠️ PROBLEMA CRÍTICO DETECTADO

La aplicación **NO puede guardar datos en Google Fit** porque falta la configuración del `VITE_GOOGLE_CLIENT_ID`.

## 📋 Pasos para Configurar

### 1. Obtener el Client ID de Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Selecciona tu proyecto `titan-coach-a7a76` (o créalo si no existe)
3. Navega a **APIs & Services > Credentials**
4. Si no tienes un OAuth 2.0 Client ID, créalo:
   - Click en **+ CREATE CREDENTIALS**
   - Selecciona **OAuth client ID**
   - Application type: **Web application**
   - Authorized JavaScript origins: 
     - `http://localhost:5173` (desarrollo)
     - `https://tu-dominio-vercel.vercel.app` (producción)
   - Authorized redirect URIs:
     - `http://localhost:5173` (desarrollo)
     - `https://tu-dominio-vercel.vercel.app` (producción)

5. Copia el **Client ID** que se genera (formato: `XXXXXXXXX-XXXXXXXXXXXXXXXX.apps.googleusercontent.com`)

### 2. Habilitar Google Fitness API

1. En Google Cloud Console, ve a **APIs & Services > Library**
2. Busca **Fitness API**
3. Click en **ENABLE**

### 3. Configurar el archivo .env

Reemplaza en tu archivo `.env`:

```env
VITE_GOOGLE_CLIENT_ID=TU_CLIENT_ID_AQUI.apps.googleusercontent.com
```

**IMPORTANTE**: El Client ID actual en `.env` es un placeholder. Debes reemplazarlo con tu Client ID real.

### 4. Reiniciar el servidor de desarrollo

```bash
npm run dev
```

## 🧪 Verificar que Funciona

1. Abre la consola del navegador (F12)
2. Deberías ver: `✅ Google Fit Client inicializado correctamente`
3. Al agregar comida o hidratación, verás: `✅ Nutrición guardada en Google Fit`
4. Si hay errores, verás mensajes como:
   - `❌ VITE_GOOGLE_CLIENT_ID no está configurado en .env`
   - `❌ Error obteniendo token: ...`

## 🔒 Scopes Configurados

La app solicita los siguientes permisos de Google Fit:

- `fitness.activity.read` - Leer actividad física
- `fitness.body.read` - Leer datos corporales (peso)
- `fitness.body.write` - Escribir datos corporales
- `fitness.nutrition.read` - Leer nutrición
- `fitness.nutrition.write` - Escribir nutrición
- `fitness.activity.write` - Escribir actividades/entrenamientos

## 🐛 Solución de Problemas

### Error: "Google Fit Client no inicializado"
- Verifica que `VITE_GOOGLE_CLIENT_ID` esté en `.env`
- Reinicia el servidor (`npm run dev`)

### Error: "popup-blocked"
- Permite popups en tu navegador para localhost

### Error: "unauthorized-domain"
- Agrega tu dominio en Google Cloud Console > OAuth Consent Screen

### Los datos no se guardan en Google Fit
- Abre la consola y busca mensajes con ❌
- Verifica que hayas autorizado los permisos cuando apareció el popup
- Revisa que el token no esté expirado (se refresca automáticamente)

## 📱 Testing en Dispositivo Móvil

Si despliegas en producción (Vercel), asegúrate de:

1. Agregar tu dominio de Vercel a "Authorized JavaScript origins"
2. Actualizar `VITE_GOOGLE_CLIENT_ID` en las variables de entorno de Vercel

## ✅ Estado Actual

**BUGS CORREGIDOS**:
- ✅ Agregado `VITE_GOOGLE_CLIENT_ID` al `.env` (necesita configuración real)
- ✅ Mejorado manejo de errores con logs claros (✅/❌)
- ✅ Validación de Client ID en `initGoogleFitClient()`
- ✅ Refresh de token 1 minuto antes de expirar
- ✅ Mejor propagación de errores en funciones write*
- ✅ Logs informativos en consola para debugging
- ✅ **BUG CRÍTICO**: Corregido formato de datos de nutrición (keys incorrectas causaban error 400)
  - Cambio: `calories` → `nutrients.calories`
  - Cambio: `protein` → `nutrients.protein`
  - Cambio: `fat.total` → `nutrients.fat.total`
  - Cambio: `carbs.total` → `nutrients.carbs.total`
  - Agregado: Nombre de comida como `strVal` en el punto de datos
- ✅ **BUG**: Script de Google Identity se inicializa asíncronamente
  - Solución: Retry automático cada 500ms hasta 10 segundos
- ✅ **BUG**: Error de cámara "NotFoundError: Requested device not found"
  - Solución: Fallback a cámara frontal si trasera no está disponible

**PENDIENTE**:
- ⚠️ Configurar el Client ID real de Google Cloud Console

**ERRORES RESUELTOS DEL LOG**:
1. ~~`⚠️ Google Identity Services script no cargado aún`~~ → Ahora espera y reinicia automáticamente
2. ~~`Error accessing camera: NotFoundError`~~ → Ahora usa fallback a cámara frontal
3. ~~`Failed to load resource: 400`~~ → Formato de nutrición corregido con prefijo `nutrients.`
4. ~~`❌ Error writing nutrition`~~ → Keys corregidas según API de Google Fit
