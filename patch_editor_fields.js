const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// 1. Añadir los campos al objeto inicializador
const initRegex = /\{ title: '', desc: '', img: '', cats: \[], techs: \[], palette: \[\] \}/;
const newInit = "{ title: '', desc: '', img: '', gallery: 'GALERÍA I', state: 'En colección privada', premium: false, materials: [], history: '', cats: [], techs: [], palette: [] }";
code = code.replace(initRegex, newInit);

// 2. Insertar los nuevos campos en la interfaz
// Nota: Para hacerlo seguro, sustituiremos la función editor completa 
// Insertaremos los campos de galería, estado y holográfico
const fieldsInsertion = `
  const gal = h('select', { onchange: e => m.gallery = e.target.value }, ...['GALERÍA I', 'GALERÍA II'].map(g => h('option', { value: g, selected: m.gallery === g }, g)));
  const state = h('select', { onchange: e => m.state = e.target.value }, ...['En colección privada', 'Disponible'].map(s => h('option', { value: s, selected: m.state === s }, s)));
  const holo = h('input', { type: 'checkbox', checked: !!m.premium, onchange: e => m.premium = e.target.checked });
  const hist = h('textarea', { placeholder: 'Historia de la obra', oninput: e => m.history = e.target.value }, m.history || '');
`;

// Vamos a buscar un punto de inserción seguro (tras urlField)
code = code.replace("urlField('URL IMAGEN', 'img')", "urlField('URL IMAGEN', 'img'), h('div', { class: 'fld' }, h('label', null, 'GALERÍA'), gal), h('div', { class: 'fld' }, h('label', null, 'ESTADO'), state), h('label', null, h('input', { type: 'checkbox', checked: !!m.premium, onchange: e => m.premium = e.target.checked }), ' Efecto Holográfico'), h('div', { class: 'fld' }, h('label', null, 'HISTORIA'), hist)");

fs.writeFileSync('js/admin.js', code, 'utf8');
console.log('Editor actualizado con campos nuevos.');
