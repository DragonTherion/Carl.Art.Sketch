# Carl Art Sketches - Galería de Obras Online

## 📋 Información

Aplicación de galería de obras con derecho protegidos, sincronización en nube y servidor backend separado.

## ✅ Cambios Recientes

### 1. Subida de Obras Online
- **UPSERT**: Ahora las obras se actualizan sin borrar todas las existentes
- **Endpoint `/api/exportWorks`**: Descarga del JSON completo de todas las obras
- El botón "SUBIR OBRA" ahora sincroniza mejor con la nube

### 2. Reseteo de Contraseña
- **Nuevo botón "RESET PASSWORD"** en el panel de administrador
- Genera un **token de administración** único
- El token se puede usar en lugar de la contraseña bcrypt
- El token expira en **24 horas** automáticamente

## 🚀 Uso

### Iniciar como Administrador
1. Presiona `Ctrl+Shift+A` o haz clic en el año en el footer para iniciar sesión
2. Introduce tu contraseña actual (bcrypt)
3. Si no tienes contraseña, se te pedirá crear una de 12+ caracteres

### Resetear Contraseña
1. Inicia sesión como administrador
2. Haz clic en el botón **"RESET PASSWORD"** en la barra de administrador
3. Se descargará un archivo `admin-reset-token.txt`
4. Guarda el token en el archivo `.env`:
   ```
   ADMIN_TOKEN=TU_TOKEN_AQUI
   ```

### Publicar Obras Online
1. Edita o añade obras desde el panel de administrador
2. El botón ahora **sincroniza con la nube sin borrar todo**
3. Usaremos el archivo `CONFIG_PUBLIC` para actualizar el hosting

## 📁 Estructura del Proyecto

```
Carl.Art.Sketch/
├── server.js              # Backend con API y PostgreSQL
├── package.json            # Dependencias Node.js
├── Dockerfile             # Contenedor Docker
├── docker-compose.yml      # Servicios Docker
├── .env                   # Configuración (BASE DE DATOS + ADMIN_TOKEN)
├── index.html             # Cliente HTML
├── data/
│   ├── obras.json         # Base de datos pública
│   └── opciones.json      # Configuración de opciones
└── js/
    ├── admin.js           # Panel de administración
    ├── datos.js           # Lógica de datos y API
    ├── galeria.js         # Galería 3D
    └── visor.js           # Visor de tarjetas
```

## 🔧 Dependencias

- `express` - Servidor web
- `node-fetch` - Solicitudes HTTP
- `pg` - PostgreSQL client
- `bcrypt` - Autenticación segura

## 🌐 Servidores

| Servidor | Puerto | Descripción |
|----------|--------|-------------|
| Backend/API | 3001 | Puerto definido en .env |
| Frontend/HTTP | 3002 | Puerto para hosting/Docker |

## 📝 API Endpoints

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/gallery` | Obtener todas las obras |
| POST | `/api/gallery` | Subir/Actualizar obras (UPSERT) |
| GET | `/api/exportWorks` | Exportar obras al JSON |
| GET | `/api/auth/reset` | Obtener nuevo token de administrador |
| POST | `/api/auth/verify` | Verificar autenticación (password o token) |
| POST | `/api/auth/password` | Cambiar contraseña |

## 💾 Configuración .env

```env
ENCRYPTION_KEY=57375986e2bc48f2ba870d8a8670f63d190ef23ce71ecb5dcd1388dca4ba2339
PORT=3002
DATABASE_URL=postgresql://usuario:password@host/bd?sslmode=require
ADMIN_TOKEN=  # Genera desde RESET PASSWORD y colócalo aquí
```

## 📖 Modos de Autenticación

1. **Bcrypt (original)** - Contraseña mediante algoritmo bcrypt en PostgreSQL
2. **Token** - Nuevo token generado desde "RESET PASSWORD"

## 🔒 Seguridad

- La autenticación puede usar tanto password bcrypt como token
- El token tiene validez de 24 horas
- Se prohíben capturas de pantalla para usuarios no autenticados
- Los datos se cifran usando bcrypt

---

**Licencia libre** - Uso en cualquier proyecto legal.