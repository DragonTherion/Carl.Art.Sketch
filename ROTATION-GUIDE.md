# 🔐 Guía de Rotación de Credenciales

## 🚨 ADVERTENCIA CRÍTICA

Las siguientes credenciales han sido expuestas y **DEBEN ROTARSE INMEDIATAMENTE**:

1. **DATABASE_URL** - Contiene credenciales de PostgreSQL
2. **ADMIN_TOKEN** - Token de administrador
3. **ENCRYPTION_KEY** - Clave de encriptación

---

## 📋 Opciones de Rotación

### Opción 1: Script Automático (Recomendado)

```bash
# Simular rotación (dry-run)
node rotate-credentials.js --all --dry-run

# Ejecutar rotación real
node rotate-credentials.js --all
```

### Opción 2: Rotación Manual

#### 1. Rotar PostgreSQL Password

**Pasos para Neon.tech:**
1. Ingresar a [Neon Dashboard](https://console.neon.tech)
2. Seleccionar el proyecto `ep-dry-hill-beanw834-pooler`
3. Ir a "Connection & Auth"
4. Generar nueva contraseña para `neondb_owner`
5. Actualizar `DATABASE_URL` en el archivo `.env`

```bash
# Generar contraseña segura
node -e "const crypto = require('crypto'); console.log(crypto.randomBytes(16).toString('hex'));"
```

#### 2. Rotar ADMIN_TOKEN

```bash
# Generar nuevo token
node -e "const crypto = require('crypto'); const t = crypto.randomBytes(16).toString('hex') + '-' + Math.floor(Date.now()/1000); console.log(t);"
```

Actualizar en `.env`:
```env
ADMIN_TOKEN=nuevo_token_aqui
```

#### 3. Rotar ENCRYPTION_KEY

```bash
# Generar nueva clave
node -e "const crypto = require('crypto'); console.log(crypto.randomBytes(32).toString('hex'));"
```

Actualizar en `.env`:
```env
ENCRYPTION_KEY=nueva_clave_aqui
```

---

## 🔄 Procedimiento Completo

### Paso 1: Preparar las nuevas credenciales

```bash
# Ejecutar script de generación
node rotate-credentials.js --generate-password
node rotate-credentials.js --generate-token  
node rotate-credentials.js --generate-key
```

### Paso 2: Actualizar Neon.tech

1. Acceder a Neon Dashboard
2. Ir a Connection & Auth
3. Cambiar la contraseña del usuario `neondb_owner`
4. Copiar la nueva DATABASE_URL

### Paso 3: Actualizar .env

```bash
# Editar el archivo .env con las credenciales nuevas
nano .env
```

Ejemplo de .env actualizado:
```env
ENCRYPTION_KEY=abc123...def456 (64 caracteres)
PORT=3002
DATABASE_URL=postgresql://neondb_owner:NUEVA_PASSWORD@ep-dry-hill-beanw834-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
ADMIN_TOKEN=abc123...-1234567890 (33 caracteres con timestamp)
ALLOWED_ORIGINS=http://localhost:3002,http://localhost:3001
```

### Paso 4: Probar la configuración

```bash
# Reiniciar el servidor
npm restart

# Verificar que funciona
curl http://localhost:3002/api/gallery
```

### Paso 5: Actualizar frontend (si es necesario)

Si el frontend tiene el ADMIN_TOKEN hardcodeado, actualizar:
- `js/ambiente.js`
- Cualquier archivo que use `process.env.ADMIN_TOKEN`

---

## 🛡️ Prevención de Futuras Exposiciones

1. **Nunca** subir `.env` a repositorios públicos
2. Agregar `.env` a `.gitignore`:
   ```
   # Variables de entorno
   .env
   .env.local
   .env.*.local
   ```
3. Usar `dotenv-safe` para validar variables obligatorias
4. Implementar secretos en GitHub Actions/GitLab CI para despliegues

---

## 🧹 Funciones de Cleanup (Memory Management)

Este documento ha sido actualizado con información sobre las funciones de limpieza implementadas en el proyecto.

### 🔄 ¿Por qué son necesarias?

Las páginas web modernas con animaciones continuas (RequestAnimationFrame) y event listeners pueden crear **memory leaks** si no se limpian correctamente cuando el usuario navega fuera de la página o cierra componentes.

### 📋 Funciones de Cleanup Disponibles

| Archivo | Función Global | Uso |
|---------|---------------|-----|
| `js/ambiente.js` | `window.cleanupEmbers()` | Limpia el canvas de embers y animaciones |
| `js/galeria.js` | `window.cleanupGalleryAnimations()` | Detiene animaciones de galería |
| `js/parallax.js` | `window.cleanupParallax()` | Detiene efectos parallax y RAF |
| `js/admin.js` | Internal (`exitAdmin()`) | Limpia preview de tilt automáticamente |

### 💡 Cómo Usarlas

#### Opción 1: Llamada manual desde consola
```javascript
// En la consola del navegador
window.cleanupEmbers()
window.cleanupGalleryAnimations()
window.cleanupParallax()
```

#### Opción 2: Llamadas automáticas (recomendado)
Las funciones de cleanup se llaman automáticamente cuando:
- Se cierra el modo admin (`exitAdmin()`)
- Se navega fuera de la página usando `beforeunload`

#### Opción 3: Integración con SPA/Router
```javascript
// En tu router o gestor de rutas
window.addEventListener('beforeunload', () => {
  if (window.cleanupEmbers) window.cleanupEmbers();
  if (window.cleanupGalleryAnimations) window.cleanupGalleryAnimations();
  if (window.cleanupParallax) window.cleanupParallax();
});
```

### 🛠️ Implementación Técnica

#### Ejemplo: cleanup embers
```javascript
// js/ambiente.js
let emberRaf = 0;
let emberAlive = true;

function emberLoop(timestamp) {
  if (!emberAlive) return;
  // ... animación ...
  emberRaf = requestAnimationFrame(emberLoop);
}

window.cleanupEmbers = function() {
  emberAlive = false;
  cancelAnimationFrame(emberRaf);
  emberRaf = 0;
  // Limpiar otros recursos...
};
```

### 📊 Verificación de Memory Leaks

Para verificar que no hay memory leaks:

```javascript
// En Chrome DevTools → Memory → Heap Snapshot
// 1. Abrir la página principal
// 2. Realizar navegación entre vistas
// 3. Verificar que el número de Event Listeners no crece exponencialmente
// 4. Verificar que los RAF se cancelan (veremos "cancelled" en Performance)
```

### 🐛 Debugging común

#### Problema: Animación sigue ejecutándose
```javascript
// Verificar estado
console.log('RAF activos:', window.raf); // Si existe

// Forzar cleanup
window.cleanupEmbers?.();
```

#### Problema: Event listeners no removidos
```javascript
// Verificar listeners
getEventListeners(document.querySelector('#embers')); // Solo en Chrome DevTools
```

---

## 📞 Soporte

Si tienes problemas con la rotación:
1. Usar el backup: `.env.backup`
2. Contactar al administrador del proyecto
3. Verificar logs de PostgreSQL en Neon Dashboard