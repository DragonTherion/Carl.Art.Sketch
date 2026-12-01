const fs = require('fs');

const adminCode = \`/* MODO ADMINISTRADOR - Versión Final Corregida */
(function (T) {
'use strict';
const { $, h, clamp, toast, modal, closeModals, safeUrl, nextTick } = T;
let bar = null;

function enterAdmin() { 
  T.admin = true; 
  try { localStorage.setItem(T.SS, '1'); } catch (e) {} 
  buildBar(); 
  if (T.render) T.render(); 
}

function exitAdmin() { 
  T.admin = false; 
  try { localStorage.removeItem(T.SS); } catch (e) {} 
  if (bar) { bar.remove(); bar = null; } 
  document.body.classList.remove('is-admin'); 
  closeModals(); 
  if (T.render) T.render(); 
}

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
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw.value })
      });
      const res = await apiRes.json();
      if (apiRes.ok && res.ok) {
        m.close(); enterAdmin(); toast('¡Bienvenido!');
      } else {
        msg.textContent = res.error || 'Contraseña incorrecta.';
      }
    } catch (e) {
      msg.textContent = 'Error de conexión.';
    }
    go.disabled = false;
  };
  go.onclick = run;
  pw.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  const m = modal({ title: 'Acceso Administrador', body: [h('div', { class: 'fld' }, pw), msg], actions: [go] });
  setTimeout(() => pw.focus(), 50);
}

async function fileToData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function editor(orig) {
  if (!T.admin) return;
  let m = JSON.parse(JSON.stringify(orig || { title: '', desc: '', img: '', year: '', paper: '', cats: [], techs: [], palette: [], insignia: 'normal' }));
  const isNew = !orig;
  const msg = h('p', { class: 'msg' });
  const pv = h('div', { class: 'pvbox' });
  const refresh = () => { pv.replaceChildren(T.cardEl(m, true).persp); };

  const urlField = (label, key) => {
    const inp = h('input', { type: 'text', value: m[key] });
    inp.oninput = () => { m[key] = inp.value; refresh(); };
    const fi = h('input', { type: 'file', style: 'display:none', accept: 'image/*' });
    fi.onchange = async () => {
      if (fi.files[0]) {
        m[key] = await fileToData(fi.files[0]);
        inp.value = "[Archivo Local]";
        refresh();
      }
    };
    return h('div', { class: 'fld' }, h('label', null, label), h('div', { class: 'inl' }, inp, h('button', { class: 'btn', onclick: () => fi.click() }, 'ARCHIVO')));
  };

  const pDatos = h('div', { class: 'tabp' },
    h('div', { class: 'fld' }, h('label', null, 'TÍTULO'), h('input', { type: 'text', value: m.title, oninput: e => { m.title = e.target.value; refresh(); } })),
    urlField('URL IMAGEN', 'img')
  );

  const save = h('button', { class: 'btn main', onclick: async () => {
    if (!m.img) { msg.textContent = 'Falta la imagen.'; return; }
    if (isNew) T.DB.works.unshift(m);
    else { const i = T.DB.works.findIndex(x => x.id === orig.id); T.DB.works[i] = m; }
    T.persist(); md.close(); T.render(); toast('Guardado.');
  } }, 'GUARDAR');

  const md = modal({ title: isNew ? 'Subir obra' : 'Editar obra', wide: true,
    body: [h('div', { class: 'edgrid' }, h('div', null, pDatos, msg), h('div', { class: 'pvcol' }, pv))],
    actions: [h('button', { class: 'btn', onclick: () => md.close() }, 'CANCELAR'), save] });
  refresh();
}

addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyA') {
    e.preventDefault();
    if (T.admin) exitAdmin(); else promptLogin();
  }
}, true);

T.promptLogin = promptLogin;
window.openAdminLogin = promptLogin;
document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) yr.addEventListener('click', promptLogin);
});
})(window.TCG);\`;

fs.writeFileSync('js/admin.js', adminCode, 'utf8');
