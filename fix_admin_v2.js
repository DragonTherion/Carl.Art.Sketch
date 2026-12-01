const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// 1. Restaurar pDatos que faltaba en el objeto body del modal
const search = "acts.unshift(del);\\n  }\\n      urlField";
const replace = "acts.unshift(del);\\n  }\\n  const pDatos = h('div', { class: 'tabp' }, urlField";
code = code.replace(/acts\.unshift\(del\);\s*}\s*urlField/, "acts.unshift(del);\n  }\n  const pDatos = h('div', { class: 'tabp' }, urlField");

// 2. Corregir el cierre de pDatos
code = code.replace(/h\('div', { class: 'fld' }, h\('label', null, '\\\\u00a0'\), sw\)\);\s*}\s*}/, "h('div', { class: 'fld' }, h('label', null, '\\\\u00a0'), sw)));");

// 3. CSP fix (listener footer)
const listener = \`
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) yr.addEventListener('click', () => { if(T.promptLogin) T.promptLogin(); });
});
window.openAdminLogin = () => { if(T.promptLogin) T.promptLogin(); };
\`;
code = code.replace('})(window.TCG);', listener + '\\n})(window.TCG);');

fs.writeFileSync('js/admin.js', code, 'utf8');
