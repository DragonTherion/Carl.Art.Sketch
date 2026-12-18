# 🎨 Design System Moderno

## 📁 Archivos CSS Modernos

| Archivo | Propósito |
|---------|-----------|
| `theme-modern.css` | Variables, temas y componentes básicos |
| `gallery-modern.css` | Estilos de galería y cards modernos |
| `filters-modern.css` | Filtros y barra de controles |

## 🚀 Cómo Usar

### Incluir en HTML
```html
<!-- Tema moderno -->
<link rel="stylesheet" href="css/design-modern/theme-modern.css">

<!-- Galería moderna -->
<link rel="stylesheet" href="css/design-modern/gallery-modern.css">

<!-- Filtros modernos -->
<link rel="stylesheet" href="css/design-modern/filters-modern.css">
```

### Componentes Disponibles

#### Cards de Galería Modernos
```html
<div class="gallery-card-modern">
  <img src="obra.jpg" class="gallery-card-img" alt="Título obra">
  <div class="gallery-card-overlay">
    <div class="gallery-card-info">
      <h3 class="gallery-card-title">Título de la obra</h3>
      <div class="gallery-card-meta">
        <span class="gallery-card-tag">Año 2024</span>
        <span class="gallery-card-tag">Acuarela</span>
      </div>
    </div>
  </div>
  <span class="gallery-badge gallery-badge-premium">Premium</span>
</div>
```

#### Botones Modernos
```html
<button class="btn-modern primary">Botón Principal</button>
<button class="btn-modern secondary">Botón Secundario</button>
<button class="btn-modern outline">Botón de Contorno</button>
```

#### Grid Responsivo
```html
<div class="grid-responsive">
  <!-- Cards de galería -->
</div>
```

## 🎯 Beneficios del Diseño Moderno

### ✅ Ventajas
- **Diseño limpio y minimalista**
- **Sombras suaves y profundidad sutil**
- **Transiciones fluidas**
- **Responsive total**
- **Dark mode integrado**
- **Backdrops con efecto glass**
- **Animaciones suaves**

### 🔄 Compatibilidad
- Mantiene toda la funcionalidad existente
- No interfiere con los scripts actuales
- Puedes migrar gradualmente

## 📋 Migración Paso a Paso

### Paso 1: Probar el diseño
```html
<!-- Agrega al final del <head> -->
<link rel="stylesheet" href="css/design-modern/theme-modern.css" onload="this.media='all'">
```

### Paso 2: Reemplazar clases
- `galeria-card-pro` → `gallery-card-modern`
- `.preloader` → Mantener (estilos principales)

### Paso 3: Ajustar JavaScript
Los estilos modernos no requieren cambios en JavaScript, pero puedes aprovechar:
- `btn-modern` para nuevos botones
- `grid-responsive` para layouts modernos

## 🧪 Testing

```bash
# Verificar sintaxis
npx stylelint css/design-modern/*.css
```

## 🎨 Personalización

Puedes personalizar colores modificando variables CSS en `theme-modern.css`:

```css
:root {
  --primary-start: #tu-color;
  --primary-end: #tu-color;
  --shadow-xl: 0 20px 25px rgba(0, 0, 0, 0.15);
}
```

## ⚠️ Notas

- Este diseño es **opcional** y no reemplaza el diseño actual
- Puedes usarlo parcialmente o completamente
- Está pensado para coexistir con el sistema actual