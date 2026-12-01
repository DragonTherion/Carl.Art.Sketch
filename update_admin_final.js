const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// Añadimos botón Extraer de imagen
const extrairBtn = "h('button', { class: 'btn', onclick: async () => { toast('Extrayendo...'); const p = await T.extraerPaleta(m.img); if(p) { m.palette = p; renderPal(); } } }, '⚡ EXTRAER DE IMAGEN')";

// Mejoramos la lógica del renderizado de paleta para incluir el botón
code = code.replace("h('label', { class: 'sec-title' }, 'PALETA DE COLORES'), palContainer",
                    "h('label', { class: 'sec-title' }, 'PALETA DE COLORES'), " + extrairBtn + ", palContainer");

// Reemplazamos la renderización del grafo para que sea más visual (nodos)
const graphCode = `h('div', { class: 'col-full' }, 
        h('label', { class: 'sec-title' }, 'TÉCNICAS (CONECTAR NODOS)'),
        h('div', { class: 'tech-graph-box', style: 'display:grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 10px; border: 1px solid #ccc;' }, 
            ...techOptions.map(t => h('button', { 
                class: 'node-btn' + (m.techs.includes(t) ? ' active' : ''),
                onclick: () => { m.techs = m.techs.includes(t) ? m.techs.filter(x => x !== t) : [...m.techs, t]; refresh(); }
            }, t))
        )
      )`;

// Actualizar la función renderLayout con el nuevo grafo
code = code.replace(/h\('div', \{ class: 'col-full' \}, \n\s*h\('label', \{ class: 'sec-title' \}, 'TÉCNICAS'[^]*?\}\)\n\s*\)/, graphCode);

fs.writeFileSync('js/admin.js', code);
console.log('Editor finalizado.');
