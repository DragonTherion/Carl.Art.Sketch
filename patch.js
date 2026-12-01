const fs = require('fs');
let c = fs.readFileSync('js/admin.js', 'utf8');

// Asegurar que openAdminLogin esté definido y funcione
const openLoginDef = "\nwindow.openAdminLogin = function() { if (T.promptLogin) T.promptLogin(); else if (typeof promptLogin === 'function') promptLogin(); };\n";

if (!c.includes('window.openAdminLogin')) {
    c = c.replace('})(window.TCG);', openLoginDef + '})(window.TCG);');
}

// Asegurar que el listener del DOM esté presente para que el clic funcione siempre
const domListener = `
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') {
    setTimeout(() => { if (typeof enterAdmin === 'function') enterAdmin(); }, 100);
  }
  const yr = document.getElementById('yr');
  if (yr) yr.addEventListener('click', () => { window.openAdminLogin(); });
});
`;

if (!c.includes('DOMContentLoaded')) {
    c = c.replace('})(window.TCG);', domListener + '})(window.TCG);');
}

fs.writeFileSync('js/admin.js', c);
