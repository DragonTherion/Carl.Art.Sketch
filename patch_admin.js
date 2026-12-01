const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// 1. Corregir error de sintaxis en línea 238 (paréntesis extra y falta de cierre)
code = code.replace(/sw\)\)\);/g, "sw));");

// 2. Cerrar el IIFE correctamente
if (!code.trim().endsWith('})(window.TCG);')) {
    code = code.trim() + '\n})(window.TCG);';
}

// 3. Añadir persistencia y CSP fix
const injection = \`
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) yr.addEventListener('click', () => { if(T.promptLogin) T.promptLogin(); });
});
window.openAdminLogin = () => { if(T.promptLogin) T.promptLogin(); };
\`;

code = code.replace('})(window.TCG);', injection + '\n})(window.TCG);');

fs.writeFileSync('js/admin.js', code, 'utf8');
