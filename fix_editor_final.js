const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// Reparar la estructura del editor que estaba rota
// El problema es que el array 'body' del modal no tiene 'pDatos' definido ni cierra bien las estructuras
const brokenCode = "h('div', { class: 'row2' }, h('div', { class: 'fld' }, h('label', null, 'INSIGNIA'), insig), h('div', { class: 'fld' }, h('label', null, '\\u00a0'), sw));";
const fixedCode = "h('div', { class: 'row2' }, h('div', { class: 'fld' }, h('label', null, 'INSIGNIA'), insig), h('div', { class: 'fld' }, h('label', null, '\\u00a0'), sw)),\n  const pDatos = h('div', { class: 'tabp' }, urlField('URL DE IMAGEN', 'img', 'https://…/mi-boceto.jpg'), h('div', { class: 'fld' }, h('label', null, 'PALETA DE COLORES'), palBox, palMsg), h('button', { class: 'btn mini', type: 'button', onclick: calcPal }, 'RECALCULAR'), h('div', { class: 'row2' }, h('div', { class: 'fld' }, h('label', null, 'INSIGNIA'), insig), h('div', { class: 'fld' }, h('label', null, '\\u00a0'), sw)));";

code = code.replace(brokenCode, fixedCode);
fs.writeFileSync('js/admin.js', code, 'utf8');
