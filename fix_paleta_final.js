const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// Buscamos dónde se renderiza la paleta, que está generando "[object Obj]"
// y lo cambiamos para que renderice el color real.
// El error está en la parte del map de la paleta.
const badRender = '...m.palette.map(c => h(\'span\', { class: \'swatch-color\', style: \'background:\' + c + \'; width:30px; height:30px; display:inline-block; border-radius:4px;\' }))';
// Nota: m.palette puede ser un array de objetos {c: '#...', p: ...} en lugar de solo strings de colores.
const fixedRender = '...m.palette.map(c => h(\'span\', { class: \'swatch-color\', style: \'background:\' + (c.c || c) + \'; width:30px; height:30px; border-radius:4px; display:inline-block; border:1px solid #ccc;\' }))';

code = code.replace(badRender, fixedRender);
fs.writeFileSync('js/admin.js', code, 'utf8');
console.log('Paleta corregida.');
