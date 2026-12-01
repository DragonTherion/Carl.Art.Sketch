const fs = require('fs');
let code = fs.readFileSync('js/admin.js', 'utf8');

// Modificar función editor para incluir:
// 1. Grafo interactivo para TÉCNICAS
// 2. Botón "Extraer de imagen" en colores
// 3. Normalizar fuentes

const newEditor = `
  function editor(orig) {
    if (!T.admin) return;
    let m = orig ? JSON.parse(JSON.stringify(orig)) : { title: '', desc: '', img: '', gallery: 'GALERÍA I', category: 'Estilógrafo', paper: 'Genérico A5 (148 x 210 mm) 160g', state: 'En colección privada', premium: false, techs: [], materials: [], history: '', palette: [] };
    const refresh = () => { if(md) md.body[0].replaceChildren(formLayout); };
    
    // Función extraer paleta (mockup lógica original)
    const extraer = async () => {
        toast('Extrayendo paleta...');
        const p = await T.extraerPaleta(m.img);
        if(p) { m.palette = p; refresh(); }
    };

    const techOptions = ['Circulismo', 'Puntillismo', 'Esfumado', 'Garabateo', 'Trama', 'Rayado', 'Superposición', 'Achurado', 'Difumado', 'Escalonado', 'Esgrafiado'];
    const renderTechs = () => h('div', { class: 'graph-canvas' }, ...techOptions.map(t => {
        const active = m.techs.includes(t);
        return h('button', { class: 'node-btn' + (active ? ' active' : ''), onclick: () => {
            m.techs = active ? m.techs.filter(x => x !== t) : [...m.techs, t];
            refresh();
        }}, '• ' + t);
    }));

    const formLayout = h('div', { class: 'editor-grid-container' },
        h('div', { class: 'fld' }, h('label', null, 'IMAGEN URL'), h('input', { type: 'text', value: m.img, oninput: e => m.img = e.target.value })),
        h('div', { class: 'fld' }, h('label', null, 'TÉCNICAS (CONECTAR)'), h('div', { class: 'tech-graph-box' }, renderTechs())),
        h('div', { class: 'fld' }, h('label', null, 'HISTORIA'), h('textarea', { oninput: e => m.history = e.target.value }, m.history)),
        h('div', { class: 'fld' }, h('label', null, 'PALETA'), h('button', { class: 'btn', onclick: extraer }, '⚡ Extraer de imagen'))
    );

    const md = modal({ title: 'EDITAR OBRA', wide: true, body: [formLayout], actions: [h('button', { class: 'btn main', onclick: () => { T.DB.works.unshift(m); T.persist(); md.close(); T.render(); } }, 'GUARDAR')] });
  }
`;

// Insertamos la nueva versión del editor
// (Buscamos la función actual y la reemplazamos)
code = code.replace(/function editor\(orig\) \{[\s\S]*?\}\n\}\n\}\n\}\n\}/, newEditor);

fs.writeFileSync('js/admin.js', code);
