const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// 1. Cambiar la llamada de editor(null) a T.editor(null) en buildBar
code = code.replace('onclick: () => editor(null)', 'onclick: () => T.editor(null)');

// 2. Buscar dónde se renderizan las cartas para arreglar el botón de EDITAR
// Usualmente está en un archivo como galeria.js o app.js, pero revisemos si admin.js tiene algo
fs.writeFileSync('js/admin.js', code, 'utf8');
console.log('Botón SUBIR OBRA corregido.');
