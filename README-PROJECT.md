# Carl Art Sketches - Galería Online

> **Sitio web interactivo para exhibir y gestionar dibujos artísticos**

---

## 📊 **Estado del Proyecto**

### ✅ **FASE 1-2: Implementación y Corrección de Bugs**
- [x] Arquitectura modular con 18 archivos JavaScript
- [x] Sistema de galería con filtros por nodos (YAF)
- [x] Sistema de admin con autenticación
- [x] Exportación de cartas PNG (1500x2100px)
- [x] Sistema de autoguardado y sincronización

### ✅ **FASE 3: Verificación Final y Optimización**
- [x] Memory leaks corregidos con cleanup functions
- [x] RAF duplicado eliminado en visor.js y etiqueta.js
- [x] Código duplicado eliminado en admin.js
- [x] Winston logging agregado (server.js)
- [x] Sintaxis JavaScript validada
- [x] Todas las dependencias instaladas

### ⏸️ **FASE 4: Optimización de Performance**
- [ ] MANTENER COMO ESTÁ (sin optimización adicional)

---

## 🚀 **Características Principales**

### 🎨 **Galería Interactiva**
- Visualización de obras en grid
- Sistema de filtros por nodos (AÑO, PAPEL, CATEGORÍA, TÉCNICA)
- Detección automática de paletas de colores
- Overlay de protección de contenido

### 🛠️ **Modo Admin**
- Edición en tiempo real de obras
- Subida y gestión de imágenes
- Exportación de cartas PNG
- Sincronización con PostgreSQL

### 🎴 **Sistema de Cartas**
- Marcos dinámicos con SVG
- Efectos holográficos
- Purpurina y foil
- Exportación a PNG (frente y reverso)

---

## 🔧 **Configuración**

### Variables de Entorno (.env)
```env
ENCRYPTION_KEY=<64 caracteres hex>
PORT=3002
DATABASE_URL=postgresql://neondb_owner:@ep-dry-hill-beanw834-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
ADMIN_TOKEN=<token de admin>
```

### Funciones de Cleanup (Memory Management)

| Archivo | Función Global | Uso |
|---------|---------------|-----|
| `js/ambiente.js` | `window.cleanupEmbers()` | Limpia canvas de embers |
| `js/galeria.js` | `window.cleanupGalleryAnimations()` | Detiene animaciones |
| `js/parallax.js` | `window.cleanupParallax()` | Detiene parallax y RAF |
| `js/admin.js` | Internal (`exitAdmin()`) | Limpia preview de tilt |

**Ver:** `ROTATION-GUIDE.md` → Sección "Funciones de Cleanup"

---

## 🎨 **FASE 4: Diseño de Interfaz Moderna (Opcional)**

### ✅ **Paquete de Estilos Modernos Creado**

Se ha creado un paquete completo de estilos modernos en `css/design-modern/`:

| Archivo | Propósito |
|---------|-----------|
| `theme-modern.css` | Variables, temas y componentes básicos |
| `gallery-modern.css` | Estilos de galería y cards modernos |
| `filters-modern.css` | Filtros y barra de controles |
| `README.md` | Documentación del sistema de diseño |

### 🚀 **Ventajas del Diseño Moderno**

- **Diseño limpio y minimalista**
- **Sombras suaves y profundidad sutil**
- **Transiciones fluidas**
- **Responsive total**
- **Dark mode integrado**
- **Backdrops con efecto glass**
- **Animaciones suaves**

### 🧪 **Cómo Activar**

```html
<!-- Opcional: Agregar al final del <head> -->
<link rel="stylesheet" href="css/design-modern/theme-modern.css">
<link rel="stylesheet" href="css/design-modern/gallery-modern.css">
<link rel="stylesheet" href="css/design-modern/filters-modern.css">
```

> ⚠️ El diseño moderno es **opcional**. El estilo actual continúa funcionando.

---

## 📁 **Estructura del Proyecto**

```
Carl.Art.Sketch/
├── js/                      # 18 archivos JavaScript modulares
│   ├── app.js              # Arranque principal
│   ├── ambiente.js         # Canvas de fondo (embers)
│   ├── admin.js            # Modo administración
│   ├── datos.js            # Carga/gestión de datos
│   ├── etiqueta.js         # Etiquetas tipo boleto
│   ├── exportar.js         # Exportar cartas PNG
│   ├── efectos.js          # Marcos y efectos
│   ├── filtro.js           # Sistema de filtros
│   ├── galeria.js          # Renderizado galería
│ ├── hash.js               # Hash de contraseñas
│ ├── info.js               # Info de archivos
│ ├── insigian.js           # Logo CAS
│ ├── paleta.js             # Extracción paletas
│ ├── proteccion.js         # Protección de contenido
│ ├── title.js              # Título del sitio
│ ├── parallax.js           # Efecto parallax
│ ├── visor.js              # Visualización obras
│   └── tema-inicial.js     # Tema inicial (inline)
├── css/                   # 8 archivos CSS
├── data/
│   ├── obras.json         # Datos de galería pública
│   └── opciones.json      # Opciones configurables
├── assets/
│   └── icono.svg          # Logo del sitio
├── img/
│   └── patrones_marco/    # Patrones de marco
├── server.js              # Servidor Node.js con Winston logging
├── package.json           # Dependencias
├── .env                   # Variables de entorno
├── ROTATION-GUIDE.md      # Guía de rotación de credenciales
└── README-PROJECT.md      # Este archivo
```

---

## 🚀 **Iniciar el Proyecto**

### Instalación
```bash
npm install
```

### Desarrollo
```bash
npm run dev
```
> Servidor iniciado en http://localhost:3002

### Producción
```bash
npm start
```

---

## 🧪 **Verificaciones Realizadas**

| Verificación | Estado |
|-------------|--------|
| Sintaxis JavaScript | ✅ Todos archivos validados |
| Dependencias | ✅ Winston v3.19.0 instalado |
| Server.js | ✅ Sin errores |
| Admin.js | ✅ Sin errores |
| Memory Leaks | ✅ Cleanup implementado |

---

## 📚 **Documentación Relevante**

- **ROTATION-GUIDE.md** - Guión de rotación de credenciales y cleanup functions
- **FASES.md** - Documentación completa de las fases implementadas

---

## 🤝 **Contribuir**

1. Fork del repositorio
2. Crear rama `feature/nombre-funcionalidad`
3. Realizar cambios con commits claros
4. Push y crear Pull Request

---

## 📄 **Licencia**

Proyecto privado - Uso interno del artista