const fs = require('fs');
let code = fs.readFileSync('/tmp/admin_full.js', 'utf8');

// 1. Asegurar la persistencia de sesión cambiando sessionStorage por localStorage
code = code.replace(/sessionStorage/g, 'localStorage');

// 2. Corregir el evento del footer (CSP)
// Primero removemos el onclick del HTML (si no se ha hecho manualmente)
// Aquí inyectaremos el listener en el admin.js
const listenerCode = `
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) yr.addEventListener('click', () => { if(window.TCG && window.TCG.promptLogin) window.TCG.promptLogin(); });
});
`;

// Añadimos el listener antes del cierre del IIFE
code = code.replace('})(window.TCG);', listenerCode + '\n})(window.TCG);');

// 3. Sobrescribir el admin.js
fs.writeFileSync('js/admin.js', code, 'utf8');
console.log('Admin.js restaurado con lógica completa y persistencia.');
