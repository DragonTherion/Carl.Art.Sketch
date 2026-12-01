const fs = require('fs');

const fullCode = \`(function (T) {
'use strict';
const { $, h, clamp, toast, modal, closeModals, safeUrl, nextTick, hex, unhex, hashPw } = T;
let bar = null;

function enterAdmin() { T.admin = true; try { localStorage.setItem(T.SS, '1'); } catch(e){} buildBar(); T.render(); }
function exitAdmin() { T.admin = false; try { localStorage.removeItem(T.SS); } catch(e){} if(bar) bar.remove(); bar = null; document.body.classList.remove('is-admin'); closeModals(); T.render(); }

function buildBar() {
  if (bar) bar.remove();
  document.body.classList.add('is-admin');
  bar = h('div', { class: 'abar' },
    h('span', { class: 'lbl' }, h('em', null, 'MODO ADMINISTRADOR')),
    h('button', { class: 'btn main', onclick: () => editor(null) }, 'SUBIR OBRA'),
    h('button', { class: 'btn', onclick: () => exitAdmin() }, 'SALIR'));
  document.body.append(bar);
}

async function promptLogin() {
  closeModals();
  const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Contraseña' });
  const msg = h('p', { class: 'msg' });
  const go = h('button', { class: 'btn main' }, 'ENTRAR');
  const run = async () => {
    msg.className = 'msg'; msg.textContent = 'Verificando…';
    try {
      const apiRes = await fetch(window.location.origin + '/api/auth/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.value })
      });
      const res = await apiRes.json();
      if (apiRes.ok && res.ok) { m.close(); enterAdmin(); toast('¡Bienvenido!'); }
      else msg.textContent = res.error || 'Contraseña incorrecta.';
    } catch (e) { msg.textContent = 'Error de conexión.'; }
    go.disabled = false;
  };
  go.onclick = run; pw.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  const m = modal({ title: 'Acceso Administrador', body: [h('div', { class: 'fld' }, pw), msg], actions: [go] });
  setTimeout(() => pw.focus(), 50);
}

function editor(orig) {
  if (!T.admin) return;
  let m = orig ? JSON.parse(JSON.stringify(orig)) : { 
    title: '', desc: '', img: '', gallery: 'GALERÍA I', category: 'Estilógrafo', 
    paper: 'Genérico A5 (148 x 210 mm) 160g', state: 'En colección privada', premium: false, 
    techs: [], materials: [], history: '', palette: [] 
  };
  
  const refresh = () => { if(md) md.body[0].replaceChildren(renderLayout()); };

  const renderLayout = () => {
    const techOptions = ['Circulismo', 'Puntillismo', 'Esfregado', 'Esfumado', 'Garabateo', 'Trama', 'Difumado', 'Escalonado', 'Esgrafiado', 'Rayado', 'Superposición', 'Achurado'];
    
    return h('div', { class: 'editor-grid-container' },
      h('div', { class: 'col-left' },
        h('div', { class: 'fld' }, h('label', null, 'IMAGEN DE LA OBRA (URL)'), h('input', { type: 'text', value: m.img, oninput: e => { m.img = e.target.value; } })),
        h('div', { class: 'fld' }, h('label', null, 'GALERÍA'), h('select', { onchange: e => m.gallery = e.target.value }, 
          ...['GALERÍA I', 'GALERÍA II'].map(g => h('option', { value: g, selected: m.gallery === g }, g)))),
      ),
      h('div', { class: 'col-right' },
        h('div', { class: 'fld' }, h('label', null, 'CATEGORÍA'), h('select', { onchange: e => m.category = e.target.value }, 
          ...['Estilógrafo', 'Lápiz', 'Marcador'].map(c => h('option', { value: c, selected: m.category === c }, c)))),
        h('div', { class: 'fld' }, h('label', null, 'ESTADO'), h('select', { onchange: e => m.state = e.target.value }, 
          ...['En colección privada', 'Disponible'].map(s => h('option', { value: s, selected: m.state === s }, s)))),
        h('label', { class: 'sw-holo' }, h('input', { type: 'checkbox', checked: m.premium, onchange: e => { m.premium = e.target.checked; refresh(); } }), h('span', {class:'lbl-holo'}, 'Efecto Holográfico'))
      ),
      h('div', { class: 'col-full' }, 
        h('label', { class: 'sec-title' }, 'TÉCNICAS'),
        h('div', { class: 'tech-graph-box' }, 
            h('div', { class: 'graph-canvas' }, ...techOptions.map(t => h('button', { 
                class: 'node-btn' + (m.techs.includes(t) ? ' active' : ''),
                onclick: () => { m.techs = m.techs.includes(t) ? m.techs.filter(x => x !== t) : [...m.techs, t]; refresh(); }
            }, '• ' + t)))
        )
      ),
      h('div', { class: 'col-full' }, h('label', { class: 'sec-title' }, 'HISTORIA'), h('textarea', { class: 'hist-input', oninput: e => m.history = e.target.value }, m.history)),
      h('div', { class: 'col-full' }, 
        h('label', { class: 'sec-title' }, 'PALETA DE COLORES'),
        h('button', { class: 'btn', onclick: async () => { toast('Extrayendo...'); const p = await T.extraerPaleta(m.img); if(p) { m.palette = p; refresh(); } } }, '⚡ EXTRAER DE IMAGEN'),
        h('div', { class: 'pal-swatches', style: 'display:flex; gap:5px; margin-top:10px;' }, ...m.palette.map(c => h('span', { class: 'swatch-color', style: 'background:' + c + '; width:30px; height:30px; display:inline-block; border-radius:4px;' })))
      )
    );
  };

  const save = h('button', { class: 'btn main', onclick: () => {
    if (orig) { const i = T.DB.works.findIndex(x => x.id === orig.id); T.DB.works[i] = m; }
    else { m.id = 'w-' + Date.now(); T.DB.works.unshift(m); }
    T.persist(); md.close(); T.render(); toast('¡Guardado!');
  } }, 'GUARDAR');

  const md = modal({ title: 'EDITAR OBRA', wide: true, body: [renderLayout()], actions: [h('button', { class: 'btn', onclick: () => md.close() }, 'CANCELAR'), save] });
}

T.editor = editor;
window.openAdminLogin = promptLogin;
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) yr.addEventListener('click', promptLogin);
});
addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && e.code === 'KeyA') { e.preventDefault(); T.admin ? exitAdmin() : promptLogin(); } }, true);
})(window.TCG);\`;

fs.writeFileSync('js/admin.js', fullCode, 'utf8');
console.log('Admin JS final re-re-written.');
