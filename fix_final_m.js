const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// Buscamos la función editor y la corregimos
const editorRegex = /function editor\(orig\) \{[\s\S]*?const isNew = !orig;/;
const fixedEditorStart = "function editor(orig) {\n  if (!T.admin) return;\n  const isNew = !orig;\n  let m = orig ? JSON.parse(JSON.stringify(orig)) : { title: '', desc: '', img: '', cats: [], techs: [], palette: [], insignia: 'normal' };";

code = code.replace(editorRegex, fixedEditorStart);

fs.writeFileSync('js/admin.js', code, 'utf8');
