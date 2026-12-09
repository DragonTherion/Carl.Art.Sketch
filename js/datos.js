/* Datos: carga de data/obras.json, borrador local, publicación, respaldo y restauración */
(function (T) {
'use strict';
const { h, uid, toast, modal, download } = T;
const LS = 'tcg_gallery_v1', SS = 'tcg_admin_v1';
const HOLO_EFFECTS = [
  { value: 'none', label: 'Sin Efecto' },
  { value: 'rainbow-alt', label: 'Arcoíris Alternativo' },
  { value: 'rainbow-holo', label: 'Arcoíris Holográfico' },
  { value: 'artist-full-art', label: 'Arte Completo de Artista' },
  { value: 'cosmos-holo', label: 'Cosmos' },
  { value: 'electric-style', label: 'Estilo Eléctrico' },
  { value: 'ex-full-art', label: 'Ex Arte Completo' },
  { value: 'hyper-rare', label: 'Hiperrara' },
  { value: 'artist-gallery-holo', label: 'Holo de Galería de Artista' },
  { value: 'reverse-holo', label: 'Holo Inverso' },
  { value: 'radiant-holo', label: 'Holo Radiante' },
  { value: 'regular-holo', label: 'Holo Regular' },
  { value: 'classic', label: 'Holográfico Clásico' },
  { value: 'shiny-rare', label: 'Rara Brillante' },
  { value: 'illustration-rare', label: 'Rara de Ilustración' },
  { value: 'special-illustration-rare', label: 'Rara de Ilustración Especial' },
  { value: 'amazing-rare', label: 'Rareza Increíble' },
  { value: 'artist-gallery-secret-rare', label: 'Rareza Secreta de Galería' },
  { value: 'ultra-max', label: 'Ultra Max' },
  { value: 'shiny-ultra-max', label: 'Ultra Max Brillante' },
  { value: 'artist-gallery-ultra-max', label: 'Ultra Max de Galería' },
  { value: 'ultra-secret-rare', label: 'Ultra Rareza Secreta' },
  { value: 'v-full-art', label: 'V Arte Completo' },
  { value: 'shiny-v', label: 'V Brillante' },
  { value: 'v-regular', label: 'V Regular' },
  { value: 'artist-gallery-ultra-regular', label: 'V Regular de Galería' },
  { value: 'v-star', label: 'V Star' }
];
const FRAME_PATTERNS = [
  { value: 'none', label: 'Sin patrón', src: '' },
  { value: 'abstracto-01', label: 'Abstracto 01', src: 'img/patrones_marco/Abstracto_01.jpg' },
  { value: 'abstracto-02', label: 'Abstracto 02', src: 'img/patrones_marco/Abstracto_02.jpg' },
  { value: 'abstracto-03', label: 'Abstracto 03', src: 'img/patrones_marco/Abstracto_03.jpg' },
  { value: 'abstracto-04', label: 'Abstracto 04', src: 'img/patrones_marco/Abstracto_04.jpg' },
  { value: 'abstracto-05', label: 'Abstracto 05', src: 'img/patrones_marco/Abstracto_05.jpg' },
  { value: 'abstracto-06', label: 'Abstracto 06', src: 'img/patrones_marco/Abstracto_06.jpg' },
  { value: 'abstracto-07', label: 'Abstracto 07', src: 'img/patrones_marco/Abstracto_07.jpg' },
  { value: 'abstracto-08', label: 'Abstracto 08', src: 'img/patrones_marco/Abstracto_08.jpg' },
  { value: 'abstracto-09', label: 'Abstracto 09', src: 'img/patrones_marco/Abstracto_09.jpg' },
  { value: 'abstracto-10', label: 'Abstracto 10', src: 'img/patrones_marco/Abstracto_10.jpg' },
  { value: 'abstracto-11', label: 'Abstracto 11', src: 'img/patrones_marco/Abstracto_11.jpg' },
  { value: 'abstracto-12', label: 'Abstracto 12', src: 'img/patrones_marco/Abstracto_12.jpg' },
  { value: 'abstracto-13', label: 'Abstracto 13', src: 'img/patrones_marco/Abstracto_13.jpg' },
  { value: 'abstracto-14', label: 'Abstracto 14', src: 'img/patrones_marco/Abstracto_14.jpg' },
  { value: 'abstracto-15', label: 'Abstracto 15', src: 'img/patrones_marco/Abstracto_15.jpg' },
  { value: 'abstracto-16', label: 'Abstracto 16', src: 'img/patrones_marco/Abstracto_16.jpg' },
  { value: 'abstracto-17', label: 'Abstracto 17', src: 'img/patrones_marco/Abstracto_17.jpg' }
];

function holoCardAttrs(effect) {
  const attrs = {};
  const rarity = {
    'reverse-holo': 'reverse holo',
    'ex-full-art': 'ultra rare',
    'illustration-rare': 'illustration rare',
    'special-illustration-rare': 'special illustration rare',
    'hyper-rare': 'hyper rare',
    'shiny-rare': 'rare shiny'
  };
  if (rarity[effect]) attrs['data-rarity'] = rarity[effect];
  if (effect === 'artist-full-art' || effect === 'v-full-art') attrs['data-subtypes'] = 'supporter';
  if (effect.indexOf('artist-gallery-') === 0) attrs['data-artist-gallery'] = 'true';
  return attrs;
}

function holoCardClasses(effect) {
  const extra = {
    'artist-gallery-secret-rare': ['ultra-secret'],
    'artist-gallery-ultra-regular': ['v-regular']
  };
  return [effect].concat(extra[effect] || []);
}

T.HOLO_EFFECTS = HOLO_EFFECTS;
T.FRAME_PATTERNS = FRAME_PATTERNS;
T.holoCardAttrs = holoCardAttrs;
T.holoCardClasses = holoCardClasses;
T.setHoloVars = function (el, nx, ny, opacity) {
  const x = Math.max(0, Math.min(1, (nx + 1) / 2));
  const y = Math.max(0, Math.min(1, (ny + 1) / 2));
  const center = Math.max(0, Math.min(1, Math.hypot(nx, ny)));
  el.style.setProperty('--pointer-x', (x * 100).toFixed(1) + '%');
  el.style.setProperty('--pointer-y', (y * 100).toFixed(1) + '%');
  el.style.setProperty('--pointer-from-left', x.toFixed(3));
  el.style.setProperty('--pointer-from-top', y.toFixed(3));
  el.style.setProperty('--pointer-from-center', center.toFixed(3));
  el.style.setProperty('--background-x', (50 + nx * 40).toFixed(1) + '%');
  el.style.setProperty('--background-y', (50 + ny * 40).toFixed(1) + '%');
  el.style.setProperty('--card-opacity', String(opacity));
};

const base = () => ({ updated: 0, site: { title: 'CARL ART SKETCHES', sub: '', copy: '' }, auth: null, works: [], galleryOrdering: {} });

const paletaOk = a => Array.isArray(a) ? a.filter(x => x && /^#[0-9a-f]{6}$/i.test(x.c)).slice(0, 8).map(x => ({ c: x.c.toLowerCase(), p: Math.min(100, Math.max(1, Number(x.p) || 1)) })) : [];
const lista = a => Array.isArray(a) ? a.map(x => String(x).trim().slice(0, 60)).filter(Boolean).slice(0, 12) : [];
function normalizarOrdenGalerias(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result = {};
  for (const [gallery, setting] of Object.entries(value)) {
    if (!setting || typeof setting !== 'object' || Array.isArray(setting)) continue;
    const mode = ['recent', 'oldest', 'manual'].includes(setting.mode) ? setting.mode : 'recent';
    const order = Array.isArray(setting.order)
      ? [...new Set(setting.order.filter(id => typeof id === 'string').map(id => id.slice(0, 40)))].slice(0, 10000)
      : [];
    result[String(gallery).trim().slice(0, 80)] = { mode, order };
  }
  return result;
}
const listaFlexible = a => {
  if (Array.isArray(a)) return lista(a);
  if (typeof a !== 'string' || !a.trim()) return [];
  try {
    const parsed = JSON.parse(a);
    if (Array.isArray(parsed)) return lista(parsed);
  } catch (e) {}
  return lista(a.split(','));
};

/* N.º de dibujo: la posición en el orden de subida, siempre con 3 dígitos (001, 002, … 015) */
const pad3 = n => String(n).padStart(3, '0');
const numerar = works => { (works || []).forEach((w, i) => { w.num = 'N.º ' + pad3(i + 1); }); return works; };

/* Valida y limpia cualquier objeto de datos (archivo publicado, borrador o respaldo) */
function normalizar(o) {
  const d = base(); if (!o || typeof o !== 'object') return d;
  d.updated = Number(o.updated) || 0;
  d.galleryOrdering = normalizarOrdenGalerias(o.galleryOrdering);
  if (o.site && typeof o.site === 'object') {
    if (typeof o.site.title === 'string' && o.site.title.trim() && o.site.title.trim() !== 'ARCHIVO DE BOCETOS') d.site.title = o.site.title.slice(0, 120);
    if (typeof o.site.copy === 'string') d.site.copy = o.site.copy.slice(0, 200);
    if (typeof o.site.sub === 'string' && o.site.sub !== 'Estudios · Bocetos · Obra en proceso') d.site.sub = o.site.sub.slice(0, 200);
  }
  if (o.auth && typeof o.auth.salt === 'string' && /^[0-9a-f]{32}$/.test(o.auth.salt) && typeof o.auth.hash === 'string' && /^[0-9a-f]{64}$/.test(o.auth.hash)) {
    const it = Number(o.auth.it);
    if (o.auth.algorithm === 'PBKDF2-SHA256' && Number.isInteger(it) && it >= 100000 && it <= 1000000)
      d.auth = { algorithm: o.auth.algorithm, salt: o.auth.salt, hash: o.auth.hash, it };
    else if (!o.auth.algorithm && Number.isInteger(it) && it >= 1000 && it <= 100000)
      d.auth = { algorithm: 'legacy-sha256', salt: o.auth.salt, hash: o.auth.hash, it };
  }
  if (Array.isArray(o.works)) d.works = o.works.filter(w => w && typeof w === 'object').map(w => ({
    id: String(w.id || uid()).slice(0, 40),
    title: String(w.title || '').slice(0, 200), desc: String(w.desc || '').slice(0, 2000),
    img: String(w.img || '').slice(0, 20000000),
    year: String(w.year || '').trim().slice(0, 12), paper: String(w.paper || '').trim().slice(0, 120), cats: lista(w.cats), techs: lista(w.techs).map(t => t === 'SCUMBLING' ? 'CIRCULARISMO' : t), palette: paletaOk(w.palette),
    year: String(w.year || '').trim().slice(0, 12), paper: String(w.paper || '').trim().slice(0, 120), 
    gallery: String(w.gallery || 'GALERÍA I').trim(),
    galleryCover: !!w.galleryCover,
    category: String(w.category || '').trim(),
    technique: String(w.technique || '').trim(),
    materials: listaFlexible(w.materials),
    cats: lista(w.cats), techs: lista(w.techs).map(t => t === 'SCUMBLING' ? 'CIRCULARISMO' : t), palette: paletaOk(w.palette),
    file: String(w.file || '').trim().slice(0, 160), num: String(w.num || '').trim().slice(0, 24), copy: String(w.copy || '').trim().slice(0, 200), dim: String(w.dim || '').slice(0, 30), kb: Math.max(0, Number(w.kb) || 0),
    insignia: w.insignia === 'dorada' ? 'dorada' : 'normal',
    holoEffect: HOLO_EFFECTS.some(e => e.value === w.holoEffect) ? w.holoEffect : (w.premium ? 'classic' : 'none'),
    premium: HOLO_EFFECTS.some(e => e.value === w.holoEffect) ? w.holoEffect !== 'none' : !!w.premium,
    framePattern: FRAME_PATTERNS.some(p => p.value === w.framePattern) ? w.framePattern : 'none',
    fit: w.fit === 'contain' ? 'contain' : 'cover',
    created: Number(w.created) || Date.now()
  }));
  numerar(d.works);
  return d;
}

/* Opciones de las etiquetas (editables en data/opciones.json; estos valores son el respaldo) */
T.OPC = {
  papel: [
    "Canson XL Bristol - A4 (21 x 297 mm 160 g)",
    "Canson XL Mix Media - (178 x 254 mm 160 g)",
    "Genérico - A5 148 x 210 mm 160g)",
    "Genérico - B5 - (176 x 250 mm  160g)",
    "Facia Opalina (216 x 279 mm  160g)"
  ],
  categoria: [
    "Grafito y Lápices",
    "Lápices de Colores",
    "Carboncillos",
    "Bolígrafos",
    "Estilógrafos",
    "Marcadores",
    "Técnica mixta"
  ],
  tecnicas: [
    "Circulismo", "Puntillismo", "Rayado", "Superposición", "Achurado", "Esfumado", "Trama", "Garabateo", "Difumado", "Escalonado", "Esgrafiado", "PERSPECTIVA"
  ]
};
T.LS = LS; T.SS = SS; T.normalizar = normalizar; T.numerar = numerar;
T.DB = base(); T.pubUpdated = 0; T.admin = false;

/* Carga: intenta API en línea (/api/gallery), luego data/obras.json (público) y borrador local */
T.cargar = async function () {
  let pub = null;
  try {
    const r = await fetch('/api/gallery', { cache: 'no-store' });
    if (r.ok) pub = await r.json();
  } catch (e) {}

  if (!pub) {
    try { const r = await fetch('data/obras.json', { cache: 'no-store' }); if (r.ok) pub = await r.json(); } catch (e) {}
  }

  try {
    const r = await fetch('data/opciones.json', { cache: 'no-store' });
    if (r.ok) { const o = await r.json(); for (const k of ['papel', 'categoria', 'tecnicas']) { const a = lista(o[k]); if (a.length) T.OPC[k] = a; } }
  } catch (e) {}

  let draft = null; try { draft = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
  pub = normalizar(pub); draft = draft ? normalizar(draft) : null;
  T.pubUpdated = pub.updated;
  T.DB = (draft && draft.updated >= pub.updated) ? draft : pub;
  if (draft) {
    for (const [gallery, setting] of Object.entries(draft.galleryOrdering)) {
      if (!Object.prototype.hasOwnProperty.call(T.DB.galleryOrdering, gallery)) {
        T.DB.galleryOrdering[gallery] = setting;
      }
    }
  }
};

T.persist = function () {
  numerar(T.DB.works);
  T.DB.updated = Date.now();
  try { localStorage.setItem(LS, JSON.stringify(T.DB)); } catch (e) { toast('No se pudo guardar el borrador en localStorage.'); }
  
  // Si hay API backend conectada, sincronizar con la base de datos PostgreSQL
  fetch('/api/gallery', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(T.DB)
  }).then(r => {
    if (r.ok) { T.pubUpdated = T.DB.updated; }
    else { toast('No se pudieron sincronizar los cambios con el servidor (HTTP ' + r.status + ').'); }
  }).catch(e => {
    console.log('Modo offline / local: cambios guardados en borrador.');
    toast('Cambios guardados localmente, pero no se sincronizaron con el servidor.');
  });

  if (T.onPersist) T.onPersist();
};
T.sinPublicar = () => T.DB.updated > T.pubUpdated;

/* RESET PASSWORD: genera un nuevo token y lo descarga para completar la reconstrucción */
T.resetPassword = function () {
  const newToken = uid();
  const tokenData = { updated: Date.now(), site: T.DB.site, works: T.DB.works, auth: { token: newToken } };
  const size = download('admin-token.txt', 'TOKEN=' + newToken);
  if (T.onPersist) T.onPersist();
  toast('admin-token.txt descargado. Guarda el token y actualiza la configuración para que persista tras reinicio del servidor.');
};

/* PUBLICAR: descarga data/obras.json listo para reemplazar en tu hosting */
T.publicar = function () {
  const publico = { ...T.DB, auth: null };
  const size = download('obras.json', JSON.stringify(publico, null, 1));
  T.pubUpdated = T.DB.updated; if (T.onPersist) T.onPersist();
  toast('obras.json descargado (' + (size / 1048576).toFixed(2) + ' MB). Reemplaza «data/obras.json» en tu sitio.');
};

/* RESPALDO: archivo JSON con todo (obras, ajustes y contraseña cifrada) */
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()); };
T.respaldar = function () {
  if (!T.admin) return;
  const pkg = { formato: 'art-bocetos-respaldo', version: 1, fecha: new Date().toISOString(), datos: T.DB };
  const size = download('Art-BOCETOS-respaldo-' + stamp() + '.json', JSON.stringify(pkg, null, 1));
  toast('Respaldo guardado (' + (size / 1048576).toFixed(2) + ' MB, ' + T.DB.works.length + ' obras). Guárdalo en un lugar seguro.');
};

/* RESTAURACIÓN: carga un respaldo (o un obras.json) y reemplaza la galería actual */
T.restaurar = function () {
  if (!T.admin) return;
  const fi = h('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
  document.body.append(fi);
  fi.addEventListener('change', async () => {
    const f = fi.files[0]; fi.remove(); if (!f) return;
    if (!T.admin) return;
    if (f.size > 50 * 1024 * 1024) { toast('El respaldo supera el límite de 50 MB.'); return; }
    let src;
    try { src = JSON.parse(await f.text()); } catch (e) { toast('Ese archivo no es un JSON válido.'); return; }
    if (!T.admin) return;
    const raw = src && src.datos ? src.datos : src;
    if (!raw || !Array.isArray(raw.works)) { toast('No parece un respaldo de Art-BOCETOS (no contiene obras).'); return; }
    const nuevo = normalizar(raw);
    const fecha = src.fecha ? new Date(src.fecha).toLocaleString() : 'sin fecha';
    const pre = h('input', { type: 'checkbox' }); pre.checked = true;
    const m = modal({
      title: 'Restaurar respaldo',
      body: [
        h('p', { class: 'note' }, 'Archivo: ' + f.name + ' · ' + fecha),
        h('div', { class: 'stat' }, h('span', null, nuevo.works.length + ' OBRAS EN EL RESPALDO'), h('span', null, T.DB.works.length + ' OBRAS ACTUALES')),
        h('p', { class: 'note' }, 'Esto reemplazará toda la galería actual por el contenido del respaldo.' + (nuevo.auth ? ' La contraseña de administrador pasará a ser la del respaldo.' : ' La contraseña actual se conserva.')),
        h('label', { class: 'chk' }, pre, 'Descargar antes un respaldo de lo que hay ahora')
      ],
      actions: [h('button', { class: 'btn', onclick: () => m.close() }, 'CANCELAR'),
        h('button', { class: 'btn main', onclick: () => {
          if (pre.checked) T.respaldar();
          if (!nuevo.auth) nuevo.auth = T.DB.auth;
          T.DB = nuevo; T.persist(); m.close(); T.render(); toast('Respaldo restaurado: ' + nuevo.works.length + ' obras.');
        } }, 'RESTAURAR')]
    });
  });
  fi.click();
};
})(window.TCG);
