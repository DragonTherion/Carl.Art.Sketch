/* MODO ADMINISTRADOR - RECONSTRUCCIÓN V5 CON DETALLES DE IMAGEN, ANIMACIÓN 3D FLUIDA Y GALERÍA EN COLUMNA DERECHA */
(function (T) {
'use strict';
const { $, h, clamp, toast, modal, closeModals, safeUrl, nextTick, hex, unhex, hashPw } = T;
let bar = null;
let backupMenu = null;
let closeBackupMenuEvents = null;
let cleanupPreviewTilt = null; // Cleanup para bindPreviewTilt
const retiredTechniques = new Set(['GARABATEO', 'ESCALONADO']);
const techniqueKey = name => String(name || '').trim().toUpperCase();
const isRetiredTechnique = name => retiredTechniques.has(techniqueKey(name));
const uniqueTechniques = techniques => {
  const seen = new Set();
  return techniques.filter(name => {
    const key = techniqueKey(name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

function enterAdmin() { T.admin = true; try { localStorage.setItem(T.SS, '1'); } catch(e){} buildBar(); T.render(); }
function exitAdmin() {
  T.admin = false;
  try { localStorage.removeItem(T.SS); } catch(e){}
  closeBackupMenu();
  if(bar) bar.remove(); bar = null;
  document.body.classList.remove('is-admin');
  closeModals();
  if (cleanupPreviewTilt) { cleanupPreviewTilt(); cleanupPreviewTilt = null; }
  T.render();
}

function makeAdminIcon(paths) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  paths.forEach(d => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.append(path);
  });
  return svg;
}

function closeBackupMenu() {
  if (backupMenu) backupMenu.remove();
  backupMenu = null;
  if (closeBackupMenuEvents) closeBackupMenuEvents();
  closeBackupMenuEvents = null;
  const button = bar && bar.querySelector('[data-backup-menu]');
  if (button) button.setAttribute('aria-expanded', 'false');
}

function toggleBackupMenu(button) {
  if (!T.admin) return;
  if (backupMenu) {
    closeBackupMenu();
    return;
  }

  const backup = h('button', { type: 'button', role: 'menuitem', onclick: () => {
    closeBackupMenu();
    T.respaldar();
  } }, h('span', null, h('strong', null, 'RESPALDAR OBRAS'), h('small', null, 'Descargar respaldo en .json')));
  const restore = h('button', { type: 'button', role: 'menuitem', onclick: () => {
    closeBackupMenu();
    T.restaurar();
  } }, h('span', null, h('strong', null, 'RESTAURAR OBRAS'), h('small', null, 'Cargar respaldo desde .json')));
  backupMenu = h('div', { class: 'pop', role: 'menu', 'aria-label': 'Respaldo de obras' }, backup, restore);
  document.body.append(backupMenu);

  const rect = button.getBoundingClientRect();
  const left = Math.max(8, Math.min(rect.right - backupMenu.offsetWidth, window.innerWidth - backupMenu.offsetWidth - 8));
  const top = Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - backupMenu.offsetHeight - 8));
  backupMenu.style.left = left + 'px';
  backupMenu.style.top = top + 'px';
  button.setAttribute('aria-expanded', 'true');

  const onPointerDown = event => {
    if (!backupMenu || backupMenu.contains(event.target) || button.contains(event.target)) return;
    closeBackupMenu();
  };
  const onKeyDown = event => {
    if (event.key === 'Escape') {
      closeBackupMenu();
      button.focus();
    }
  };
  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown, true);
  closeBackupMenuEvents = () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('keydown', onKeyDown, true);
  };
}

function bindPreviewTilt(stage, card) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let tx = 0, ty = 0, x = 0, y = 0, vx = 0, vy = 0;
  let hovering = false, raf = 0, previous = 0;
  const animate = now => {
    const dt = Math.min(0.05, Math.max(0.001, (now - previous) / 1000));
    previous = now;
    vx += (90 * (tx - x) - 12 * vx) * dt;
    vy += (90 * (ty - y) - 12 * vy) * dt;
    x += vx * dt;
    y += vy * dt;

    if (!hovering && Math.abs(x) < 0.004 && Math.abs(y) < 0.004 && Math.abs(vx) < 0.01 && Math.abs(vy) < 0.01) {
      card.style.transform = '';
      card.style.boxShadow = '';
      cancelAnimationFrame(raf);
      raf = 0;
      return;
    }

    card.style.transform = `rotateX(${(-y * 14).toFixed(2)}deg) rotateY(${(x * 14).toFixed(2)}deg) scale(${(1 + .04 * (hovering ? 1 : Math.abs(x) + Math.abs(y) > .05 ? 1 : 0)).toFixed(3)})`;
    card.style.boxShadow = `${(-x * 18).toFixed(1)}px ${(22 - y * 14).toFixed(1)}px 44px var(--sh2), 0 0 0 1px rgba(var(--acc-rgb),.5)`;
    raf = requestAnimationFrame(animate);
  };
  const start = () => {
    if (!raf) {
      previous = performance.now();
      raf = requestAnimationFrame(animate);
    }
  };
  const move = event => {
    if (event.pointerType === 'touch' && !hovering && event.buttons === 0) return;
    const rect = stage.getBoundingClientRect();
    tx = clamp(((event.clientX - rect.left) / rect.width - .5) * 2, -1, 1);
    ty = clamp(((event.clientY - rect.top) / rect.height - .5) * 2, -1, 1);
    hovering = true;
    start();
  };
  const leave = () => {
    tx = 0;
    ty = 0;
    hovering = false;
    start();
  };

  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerdown', move);
  stage.addEventListener('pointerleave', leave);
  stage.addEventListener('pointercancel', leave);
  stage.addEventListener('pointerup', event => { if (event.pointerType === 'touch') leave(); });

  // Retornar función de cleanup
  return () => {
    cancelAnimationFrame(raf);
    raf = 0;
    stage.removeEventListener('pointermove', move);
    stage.removeEventListener('pointerdown', move);
    stage.removeEventListener('pointerleave', leave);
    stage.removeEventListener('pointercancel', leave);
    stage.removeEventListener('pointerup', event => { if (event.pointerType === 'touch') leave(); });
  };
}

async function resetPassword() {
  if (!T.admin) return;
  const confirmRes = confirm('¿Estás seguro de querer restablecer el administrador?\n\nEsto generará un nuevo token de administración.');
  if (!confirmRes) return;

  try {
    const res = await fetch(window.location.origin + '/api/auth/reset');
    const tokenData = await res.text();

    const download = (name, text) => {
      const blob = new Blob([text], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      a.remove();
      // return blob.size para mostrar tamaño en toast
      return blob.size;
    };

    toast('Token listo para descarga');
    await new Promise(r => setTimeout(r, 300));
    const size = download('admin-reset-token.txt', tokenData);
    toast(`Token descargado (${(size / 1024).toFixed(1)} KB). Guárdalo en .env en la variable ADMIN_TOKEN para usarlo como contraseña.`);

    // También descargar el JSON con las obras para que se pueda publicar
    try {
      const anotherRes = await fetch(window.location.origin + '/api/exportWorks');
      const jsonBlob = await anotherRes.blob();
      const a2 = document.createElement('a');
      a2.href = URL.createObjectURL(jsonBlob);
      a2.download = 'obras-f.json';
      a2.click();
      a2.remove();
      toast('Obras sincronizadas descargadas como base de publicación');
    } catch (e2) {
      console.error('Error al descargar obras.json:', e2);
    }
  } catch (e) {
    toast('Error al generar token. Verifica que el servidor esté ejecutándose.');
    console.error(e);
  }
}

function buildBar() {
  if (bar) bar.remove();
  document.body.classList.add('is-admin');
  const backupButton = h('button', {
    type: 'button',
    class: 'btn ibtn only',
    title: 'Respaldar o restaurar obras',
    'aria-label': 'Opciones de respaldo y restauración',
    'aria-haspopup': 'menu',
    'aria-expanded': 'false',
    'data-backup-menu': true,
    onclick: event => {
      event.stopPropagation();
      toggleBackupMenu(backupButton);
    }
  }, makeAdminIcon(['M21 8v13H3V8', 'M1 3h22v5H1z', 'M10 12h4']), h('em', null, 'RESPALDO'),
  makeAdminIcon(['m7 10 5 5 5-5', 'M12 15V3', 'M5 21h14']));
  bar = h('div', { class: 'abar' },
    h('span', { class: 'lbl' }, h('em', null, 'MODO ADMINISTRADOR')),
    h('button', { class: 'btn main', onclick: () => editor(null) }, 'SUBIR OBRA'),
    backupButton,
    h('button', { class: 'btn', onclick: () => exitAdmin() }, 'SALIR'));
  document.body.append(bar);
}

async function promptLogin() {
  closeModals();
  const pw = h('input', {
    type: 'password',
    autocomplete: 'current-password',
    placeholder: 'Contraseña de 6 caracteres',
    minlength: 6,
    maxlength: 6,
    required: true,
    style: 'width: 100%; box-sizing: border-box;'
  });
  const currentPw = h('input', {
    type: 'password',
    autocomplete: 'current-password',
    placeholder: 'Contraseña actual',
    style: 'width: 100%; box-sizing: border-box;'
  });
  const newPw = h('input', {
    type: 'password',
    autocomplete: 'new-password',
    placeholder: 'Nueva contraseña de 6 caracteres',
    minlength: 6,
    maxlength: 6,
    required: true,
    style: 'width: 100%; box-sizing: border-box;'
  });
  const confirmPw = h('input', {
    type: 'password',
    autocomplete: 'new-password',
    placeholder: 'Confirma la nueva contraseña',
    minlength: 6,
    maxlength: 6,
    required: true,
    style: 'width: 100%; box-sizing: border-box;'
  });
  const msg = h('p', { class: 'msg' });
  const go = h('button', { class: 'btn main' }, 'ENTRAR');
  const changePanel = h('div', { class: 'password-change-panel', hidden: true },
    h('div', { class: 'fld' }, h('label', null, 'CONTRASEÑA ACTUAL'), currentPw),
    h('div', { class: 'fld' }, h('label', null, 'NUEVA CONTRASEÑA'), newPw),
    h('div', { class: 'fld' }, h('label', null, 'CONFIRMAR CONTRASEÑA'), confirmPw)
  );
  const changeToggle = h('button', {
    type: 'button',
    class: 'btn mini',
    onclick: () => {
      changePanel.hidden = !changePanel.hidden;
      msg.textContent = '';
      if (!changePanel.hidden) currentPw.focus();
    }
  }, 'CAMBIAR CONTRASEÑA');
  const run = async () => {
    if (pw.value.length !== 6) {
      msg.textContent = 'La contraseña debe tener exactamente 6 caracteres.';
      return;
    }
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
  const updatePassword = async () => {
    if (newPw.value.length !== 6) {
      msg.textContent = 'La nueva contraseña debe tener exactamente 6 caracteres.';
      return;
    }
    if (newPw.value !== confirmPw.value) {
      msg.textContent = 'Las contraseñas nuevas no coinciden.';
      return;
    }
    msg.className = 'msg'; msg.textContent = 'Actualizando contraseña…';
    try {
      const apiRes = await fetch(window.location.origin + '/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: currentPw.value,
          password: newPw.value,
          confirmPassword: confirmPw.value
        })
      });
      const res = await apiRes.json();
      if (!apiRes.ok || !res.ok) {
        msg.textContent = res.error || 'No se pudo actualizar la contraseña.';
        return;
      }
      pw.value = newPw.value;
      currentPw.value = '';
      newPw.value = '';
      confirmPw.value = '';
      changePanel.hidden = true;
      msg.textContent = 'Contraseña actualizada. Ya puedes entrar con la nueva contraseña.';
    } catch (e) {
      msg.textContent = 'Error de conexión.';
    }
  };
  const updateBtn = h('button', { type: 'button', class: 'btn', onclick: updatePassword }, 'ACTUALIZAR');
  changePanel.append(updateBtn);
  newPw.addEventListener('keydown', e => { if (e.key === 'Enter') updatePassword(); });
  confirmPw.addEventListener('keydown', e => { if (e.key === 'Enter') updatePassword(); });
  go.onclick = run; pw.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  const m = modal({
    title: 'Acceso Administrador',
    body: [
      h('div', { class: 'fld' }, pw),
      msg,
      changeToggle,
      changePanel
    ],
    actions: [go]
  });
  setTimeout(() => pw.focus(), 50);
}

function editor(orig) {
  if (!T.admin) return;
  const isNew = !orig;

  let m = orig ? JSON.parse(JSON.stringify(orig)) : {
    title: '', desc: '', img: '', year: '', gallery: '', category: '',
    paper: '', state: '', premium: false, holoEffect: 'none', framePattern: 'none', techs: [],
    cats: [], galleryCover: false,
    materials: [], history: '', palette: []
  };
  m.galleryCover = !!m.galleryCover;
  if (!T.HOLO_EFFECTS.some(effect => effect.value === m.holoEffect)) {
    m.holoEffect = m.premium ? 'classic' : 'none';
  }
  if (!T.FRAME_PATTERNS.some(pattern => pattern.value === m.framePattern)) m.framePattern = 'none';
  if (!Array.isArray(m.cats)) {
    m.cats = m.category ? [m.category] : [];
  }
  if (!Array.isArray(m.techs)) m.techs = [];

  let selectedColorSub = {};
  let md = null;
  let syncBackPreview = () => {};

  const normMat = s => String(s || '').trim().toUpperCase();

  const refresh = () => {
    if (md && md.el) {
      const bodyEl = md.el.querySelector('.modal-body-content');
      const bodyScroll = bodyEl ? bodyEl.scrollTop : 0;
      const modalScroll = md.el.scrollTop;
      const newLayout = renderLayout();
      if (bodyEl) {
        bodyEl.replaceWith(newLayout);
        const updatedBody = md.el.querySelector('.modal-body-content');
        if (updatedBody) updatedBody.scrollTop = bodyScroll;
        md.el.scrollTop = modalScroll;
      }
    }
  };

  const renderLayout = () => {
    const categoriesList = [
      "Grafito y Lápices",
      "Lápices de Colores",
      "Carboncillos",
      "Bolígrafos",
      "Estilógrafos",
      "Marcadores",
      "Técnica mixta"
    ];
    const svgNode = (tag, attrs) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs).forEach(([name, value]) => node.setAttribute(name, value));
      return node;
    };
    const makeIconSvg = (...shapes) => {
      const icon = svgNode('svg', {
      viewBox: '0 0 24 24',
      class: 'category-icon-svg',
      'aria-hidden': 'true',
      focusable: 'false'
      });
      const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.55, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      icon.append(...shapes.map(([tag, attrs]) => svgNode(tag, { ...stroke, ...attrs })));
      return icon;
    };
    const createEditorSection = (title, content, className = '') => {
      return h('section', { class: `editor-section ${className}`.trim() },
        h('div', { class: 'editor-section-heading' },
          h('span', { class: 'editor-section-title' }, title)
        ),
        h('div', { class: 'editor-section-content' }, content)
      );
    };
    const createSwitch = (label, id, checked, onToggle) => h('label', { class: 'sw' },
      h('input', { type: 'checkbox', id, checked, onchange: e => onToggle(e.target.checked) }),
      h('div', { class: 'tr' }),
      h('span', { class: 't' }, label)
    );
    const categoryIcons = {
      "Grafito y Lápices": makeIconSvg(
        ['path', { d: 'm5 19 2-5L17 4a2.1 2.1 0 0 1 3 3L10 17l-5 2Z' }],
        ['path', { d: 'm14.5 6.5 3 3M7 14l3 3' }],
        ['path', { d: 'm5 19 4-1' }]
      ),
      "Lápices de Colores": makeIconSvg(
        ['path', { d: 'm5 8 3-4 3 4-1 12H6L5 8Z' }],
        ['path', { d: 'm11 7 3-4 3 4-1 13h-4l-1-13Z' }],
        ['path', { d: 'm17 8 2-3 2 3-1 12h-2l-1-12Z' }],
        ['path', { d: 'M5 8h6m0-1h6m0 1h5' }]
      ),
      "Carboncillos": makeIconSvg(
        ['path', { d: 'm6 5 4-2 7 14-4 2L6 5Z' }],
        ['path', { d: 'm6 5 4-2m3 14 4-2' }],
        ['path', { d: 'm15 4 3-1 3 14-3 1-3-14Z' }],
        ['path', { d: 'm15 4 3-1m0 15 3-1' }]
      ),
      "Bolígrafos": makeIconSvg(
        ['path', { d: 'm7 17 9-12 3 2-9 12-4 2 1-4Z' }],
        ['path', { d: 'm15 7 3 2M8 16l3 2' }],
        ['path', { d: 'm16 5 2-2 3 2-2 2M6 21l4-2' }]
      ),
      "Estilógrafos": makeIconSvg(
        ['path', { d: 'M12 3 20 11 12 21 4 11l8-8Z' }],
        ['path', { d: 'M4 11h16M9 11l3 10 3-10' }],
        ['circle', { cx: 12, cy: 12, r: 1 }]
      ),
      "Marcadores": makeIconSvg(
        ['path', { d: 'm5 6 3-3 8 8-3 3-8-8Z' }],
        ['path', { d: 'm13 11 3-3 3 3-3 3m-6 0-3 3' }],
        ['path', { d: 'm16 15 3-3 3 3-7 7-3-3 4-4Z' }]
      ),
      "Técnica mixta": makeIconSvg(
        ['path', { d: 'M20.5 13.5A8.5 8.5 0 1 1 12 3.5c4.7 0 8.5 3.8 8.5 8.5 0 1.1-.9 2-2 2H17a2 2 0 0 0-2 2c0 1.1.9 2 2 2' }],
        ['circle', { cx: 8, cy: 10, r: 1 }],
        ['circle', { cx: 12, cy: 7, r: 1 }],
        ['circle', { cx: 16, cy: 10, r: 1 }],
        ['path', { d: 'm16 20 5-5 2 2-5 5h-2v-2Z' }]
      )
    };

    const paperSizes = [
      {
        value: "Canson XL Bristol - A4 (21 x 297 mm 160 g)",
        short: "A4",
        tooltip: "Canson XL Bristol · A4\n210 × 297 mm · 160 g",
        width: 26,
        height: 37,
        matches: value => /\bA4\b|210\s*x\s*297|21\s*x\s*29,7\s*cm/i.test(value || '')
      },
      {
        value: "Canson XL Mix Media - (178 x 254 mm 160 g)",
        short: "MIX",
        tooltip: "Canson XL Mix Media\n178 × 254 mm · 160 g",
        width: 24,
        height: 34,
        matches: value => /Mix Media|178\s*x\s*254/i.test(value || '')
      },
      {
        value: "Genérico - A5 148 x 210 mm 160g)",
        short: "A5",
        tooltip: "Papel genérico · A5\n148 × 210 mm · 160 g",
        width: 21,
        height: 30,
        matches: value => /\bA5\b|148\s*x\s*210/i.test(value || '')
      },
      {
        value: "Genérico - B5 - (176 x 250 mm  160g)",
        short: "B5",
        tooltip: "Papel genérico · B5\n176 × 250 mm · 160 g",
        width: 23,
        height: 33,
        matches: value => /\bB5\b|176\s*x\s*250/i.test(value || '')
      },
      {
        value: "Facia Opalina (216 x 279 mm  160g)",
        short: "OPALINA",
        tooltip: "Facia Opalina\n216 × 279 mm · 160 g",
        width: 28,
        height: 36,
        matches: value => /Opalina|216\s*x\s*279/i.test(value || '')
      }
    ];

    const statesList = [
      "Disponible",
      "Reservado",
      "En colección privada",
      "Sólo archivo digital"
    ];

    const galleriesList = ["GALERÍA I", "GALERÍA II", "GALERÍA III", "GALERÍA IV", "GALERÍA V", "GALERÍA VI", "GALERÍA VII", "GALERÍA VIII", "GALERÍA IX"]; 

    // Helper for Image metadata format detection
    const getFormat = (url) => {
      const u = String(url || '').toLowerCase();
      if (u.includes('.png') || u.startsWith('data:image/png')) return 'PNG (.png)';
      if (u.includes('.webp') || u.startsWith('data:image/webp')) return 'WEBP (.webp)';
      if (u.includes('.gif') || u.startsWith('data:image/gif')) return 'GIF (.gif)';
      if (u.includes('.avif') || u.startsWith('data:image/avif')) return 'AVIF (.avif)';
      return 'JPEG (.jpg)';
    };

    // -------------------------------------------------------------
    // 1. COLUMNA IZQUIERDA: Título, URL Imagen, Miniatura Doble con Animación 3D e Info Detallada
    // -------------------------------------------------------------
    const titleInp = h('input', { 
      type: 'text', 
      value: m.title || '', 
      placeholder: 'Nombre / Título de la obra',
      oninput: e => { m.title = e.target.value; syncBackPreview(); }
    });

    const yearInp = h('input', {
      type: 'text',
      inputmode: 'numeric',
      maxlength: '12',
      value: m.year || '',
      placeholder: 'Año',
      oninput: e => { m.year = e.target.value.trim(); syncBackPreview(); }
    });

    const urlInp = h('input', { 
      type: 'text', 
      value: m.img || '', 
      placeholder: 'https://... o img/mi-obra.jpg',
      oninput: e => { m.img = e.target.value; refresh(); } 
    });

    // Miniaturas para el frente y el reverso
    const hasImg = !!m.img && safeUrl(m.img);
    const thumbCard = T.cardEl({ ...m, fit: 'contain' }, true);
    const thumbWrapper = h('div', { class: 'mini-thumb-wrapper' }, thumbCard.persp);
    const galleryCoverSwitch = createSwitch('Elegir carta de portada', 'gallery-cover', m.galleryCover, val => {
      m.galleryCover = val;
    });
    galleryCoverSwitch.classList.add('gallery-cover-toggle');
    const galleryCoverInput = galleryCoverSwitch.querySelector('input');
    galleryCoverInput.setAttribute('aria-label', 'Elegir carta de portada');
    galleryCoverInput.disabled = !hasImg;
    const galleryCoverControl = h('div', { class: 'gallery-cover-control' },
      galleryCoverSwitch,
      h('small', { class: 'gallery-cover-hint' },
        hasImg
          ? 'Una portada por galería; al activarla, reemplaza la anterior.'
          : 'Añade una imagen para elegir una portada.'
      )
    );

    const backPreviewParts = [];
    const updateBackPreviewPart = part => {
      const categories = m.cats && m.cats.length ? m.cats : (m.category ? [m.category] : []);
      const fields = [
        ['CATEGORÍA', categories],
        ['TÉCNICAS', Array.isArray(m.techs) ? m.techs : []],
        ['MATERIALES', Array.isArray(m.materials) ? m.materials : []],
        ['PAPEL', m.paper ? [m.paper] : []],
        ['ESTADO', m.state ? [m.state] : []],
        ['GALERÍA', m.gallery ? [m.gallery] : []]
      ].filter(([, values]) => values.length);
      part.title.textContent = m.title || 'Sin título';
      part.rows.replaceChildren(...fields.map(([label, values]) => {
        return h('div', { class: 'frow pattern-back-row' },
          h('b', null, label),
          h('div', { class: 'fchips' }, ...values.map(value => T.tag(value, { cls: 'fchip fplate', deco: 'plate' })))
        );
      }));
    };
    const makeBackPreview = pattern => {
      const preview = h('div', { class: 'pattern-back-preview back-preview-card' });
      const back = h('div', { class: 'layer bback' });
      const insignia = T.insignia(m.insignia);
      insignia.classList.add('reverse-logo');
      const title = h('h4');
      const rows = h('div', { class: 'ficha pattern-back-rows' });
      const content = h('div', { class: 'layer bwin pattern-back-content' },
        h('small', null, '✦ FICHA TÉCNICA ✦'),
        title,
        rows
      );
      const part = { root: preview, title, rows };
      backPreviewParts.push(part);
      updateBackPreviewPart(part);
      back.append(insignia, content);
      preview.append(back);
      if (pattern !== 'none') preview.append(T.marco(pattern));
      preview.append(h('i', { class: 'vedge' }));
      return part;
    };
    const backCardMock = makeBackPreview(m.framePattern).root;
    const backPerspective = h('div', { class: 'persp back-preview-persp' }, backCardMock);
    const backThumbWrapper = h('div', { class: 'mini-thumb-wrapper back-mini-thumb-wrapper' },
      h('span', { class: 'back-preview-caption' }, 'REVERSO'),
      backPerspective
    );
    cleanupPreviewTilt = bindPreviewTilt(backPerspective, backCardMock);
  const backPreviewDetails = h('div', { class: 'imginfo-details back-preview-details' });
    const holoEffectClasses = [...new Set(T.HOLO_EFFECTS.flatMap(effect => T.holoCardClasses(effect.value)))];
    const clearHoloPreview = card => {
      card.classList.remove('prem', 'holo-effect-active', ...holoEffectClasses);
      ['data-rarity', 'data-subtypes', 'data-artist-gallery'].forEach(name => card.removeAttribute(name));
      Array.from(card.children).forEach(child => {
        if (['card__glitter', 'card__shine', 'card__glare', 'card__glare2', 'shine', 'rim', 'gloss']
          .some(className => child.classList.contains(className))) child.remove();
      });
      card.style.removeProperty('--dl');
    };
    const applyHoloPreview = (card, effectValue, isBack = false) => {
      clearHoloPreview(card);
      const premium = effectValue !== 'none';
      const cssHolo = premium && effectValue !== 'classic';
      if (isBack) card.classList.toggle('card', premium);
      if (!premium) {
        card.append(h('i', { class: 'gloss', 'aria-hidden': 'true' }));
        return;
      }

      card.classList.add('prem');
      if (cssHolo) {
        const classes = T.holoCardClasses(effectValue);
        const attrs = T.holoCardAttrs(effectValue);
        card.classList.add('holo-effect-active', ...classes);
        Object.entries(attrs).forEach(([name, value]) => card.setAttribute(name, value));
        card.append(
          h('div', { class: 'card__glitter' }),
          h('div', { class: 'card__shine' }),
          h('div', { class: 'card__glare' }),
          h('div', { class: 'card__glare2' }),
          h('i', { class: 'rim' })
        );
        T.setHoloVars(card, 0, 0, 0.32);
      } else {
        card.append(h('div', { class: 'shine' }, ...T.shineKids()), h('i', { class: 'rim' }));
        card.style.setProperty('--dl', (-Math.random() * 10).toFixed(2) + 's');
      }
    };
    applyHoloPreview(thumbCard.card, m.holoEffect);
    applyHoloPreview(backCardMock, m.holoEffect, true);

    // Detailed image info fields as requested
    const imgInfoBox = h('div', { class: 'imginfo-box-pro' },
      h('div', { class: 'imginfo-front-row' },
        thumbWrapper,
        h('div', { class: 'imginfo-details' },
          h('div', { class: 'tag-row-pro' },
            h('span', { class: 'tag-blue-pro' }, 'IMG'),
            h('span', { class: 'tag-blue-pro' }, 'FRENTE'),
            h('span', { class: hasImg ? 'status-green-pro' : 'sub-info-text' }, hasImg ? '• Activo' : '• Vacío')
          ),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Dimensiones: '), hasImg ? (m.dim || '473 x 640 px') : 'Sin datos'),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Kbyte: '), hasImg ? ((m.kb || 142) + ' KB') : '0 KB'),
          h('p', { class: 'info-txt-pro' }, h('b', null, 'Formato: '), hasImg ? getFormat(m.img) : 'Desconocido')
        ),
        galleryCoverControl
      ),
      h('div', { style: 'display: flex; gap: 12px; align-items: center; margin-top: 10px; border-top: 1px solid rgba(0,0,0,0.06); padding-top: 10px;' },
        backThumbWrapper,
        backPreviewDetails
      )
    );

    const imgInfoSection = createEditorSection('VISTA PREVIA', imgInfoBox, 'preview-card-section');
    const colLeftFields = h('div', { class: 'editor-left-fields' },
      h('div', { class: 'fld editor-field-card title-field-section' }, h('label', null, 'TÍTULO'), titleInp),
      h('div', { class: 'fld editor-field-card year-field-section' }, h('label', null, 'AÑO'), yearInp),
      h('div', { class: 'fld editor-field-card image-field-section' }, h('label', null, 'IMAGEN (URL)'), urlInp)
    );
    const colLeft = h('div', { class: 'col-left' },
      colLeftFields,
      imgInfoSection
    );

    // -------------------------------------------------------------
    // 2. COLUMNA DERECHA: Categorías (Múltiples), Papel, Estado, GALERÍA, Holográfico
    // -------------------------------------------------------------
    if (!Array.isArray(m.cats)) {
      m.cats = m.category ? [m.category] : [];
    }
    const catPillsRow = h('div', { class: 'category-pills-row' },
      ...categoriesList.map(c => {
        const isSel = m.cats.includes(c);
        return h('button', {
          type: 'button',
          class: 'sub-option-pill category-icon-button' + (isSel ? ' active' : ''),
          'aria-label': c,
          'aria-pressed': isSel ? 'true' : 'false',
          'data-tooltip': c,
          onclick: (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (m.cats.includes(c)) {
              m.cats = m.cats.filter(x => x !== c);
            } else {
              m.cats.push(c);
            }
            m.category = m.cats[0] || '';
            refresh();
          }
        }, categoryIcons[c]);
      })
    );

    const paperButtons = [];
    const updatePaperSelection = () => paperButtons.forEach(({ button, paper }) => {
      const selected = paper.matches(m.paper);
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const paperSelect = h('div', {
      class: 'paper-size-options',
      role: 'group',
      'aria-label': 'Tamaño de papel'
    }, ...paperSizes.map(paper => {
      const button = h('button', {
        type: 'button',
        class: 'paper-size-option',
        'aria-label': paper.tooltip.replace('\n', ', '),
        'aria-pressed': 'false',
        'data-tooltip': paper.tooltip,
        onclick: () => {
          m.paper = paper.value;
          updatePaperSelection();
          syncBackPreview();
        }
      },
        h('span', {
          class: 'paper-sheet-icon',
          style: `--sheet-width:${paper.width}px; --sheet-height:${paper.height}px;`
        }),
        h('span', { class: 'paper-size-caption' }, paper.short)
      );
      paperButtons.push({ button, paper });
      return button;
    }));
    updatePaperSelection();

    const createIconChoiceGroup = (values, label, iconFor, getSelected, onSelect, buttonClass) => {
      const choices = [];
      const updateSelection = () => choices.forEach(({ button, value }) => {
        const selected = getSelected() === value;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      const group = h('div', {
        class: 'icon-choice-row',
        role: 'group',
        'aria-label': label
      }, ...values.map((value, index) => {
        const selected = getSelected() === value;
        const button = h('button', {
          type: 'button',
          class: `sub-option-pill category-icon-button ${buttonClass}` + (selected ? ' active' : ''),
          'aria-label': value,
          'aria-pressed': String(selected),
          'data-tooltip': value,
          onclick: e => {
            e.preventDefault();
            e.stopPropagation();
            onSelect(value);
            updateSelection();
          }
        }, iconFor(value, index));
        choices.push({ button, value });
        return button;
      }));
      updateSelection();
      return group;
    };

    const stateIcons = [
      makeIconSvg(
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'm8.5 12.2 2.3 2.3 4.8-5' }]
      ),
      makeIconSvg(
        ['rect', { x: 5, y: 10, width: 14, height: 11, rx: 2 }],
        ['path', { d: 'M8 10V7.5a4 4 0 0 1 8 0V10' }],
        ['path', { d: 'M12 14v3' }]
      ),
      makeIconSvg(
        ['path', { d: 'M3 9h18L12 4 3 9Z' }],
        ['path', { d: 'M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18' }]
      ),
      makeIconSvg(
        ['path', { d: 'M4 8.5h6l1.5 2H20v8.5H4z' }],
        ['path', { d: 'M12 12v4m-2-2 2 2 2-2' }]
      )
    ];
    const stateSelect = createIconChoiceGroup(
      statesList,
      'Estado',
      (value, index) => stateIcons[index],
      () => m.state,
      value => { m.state = value; syncBackPreview(); },
      'state-icon-button'
    );
    stateSelect.classList.add('state-icon-choice-row');
    const gallerySpineColors = ['#985e59', '#7790a3', '#758b76', '#a88a5b', '#8476a1', '#588b8c', '#a09bb8', '#4b31b3', '#a07b5e'];
    const galleryIcons = galleriesList.map((_, index) => {
      const icon = svgNode('svg', {
        viewBox: '0 0 48 112',
        class: 'gallery-spine-svg',
        'aria-hidden': 'true',
        focusable: 'false'
      });
      icon.append(
        svgNode('rect', { x: 6, y: 3, width: 36, height: 106, rx: 2, fill: '#151719', stroke: '#050607', 'stroke-width': 1.5 }),
        svgNode('path', { d: 'M8 5h3v102H8z', fill: gallerySpineColors[index], opacity: 0.72 }),
        svgNode('path', { d: 'M13 5v102M16 5v102', stroke: '#52575a', 'stroke-width': 0.7, opacity: 0.42 }),
        svgNode('path', { d: 'M6 19h36v4H6zM6 89h36v4H6z', fill: '#3b4043', stroke: '#08090a', 'stroke-width': 0.8 }),
        svgNode('path', { d: 'M18 7v100', stroke: '#ffffff', 'stroke-width': 0.5, opacity: 0.06 })
      );
      const volumeTitle = svgNode('text', {
        x: 24,
        y: 58,
        fill: '#e8e0d6',
        'font-family': 'Georgia, serif',
        'font-size': 11,
        'font-weight': 700,
        'letter-spacing': 0.8,
        'text-anchor': 'middle'
      });
      const romanNumeral = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][index] || String(index + 1);
      volumeTitle.textContent = romanNumeral;
      icon.append(volumeTitle);
      return icon;
    });
    const galSelect = createIconChoiceGroup(
      galleriesList,
      'Galería',
      (value, index) => galleryIcons[index],
      () => m.gallery,
      value => { m.gallery = value; syncBackPreview(); },
      'gallery-icon-button'
    );
    galSelect.classList.add('gallery-icon-choice-row');

    const holoEffectIcon = effect => {
      if (effect.value === 'none') {
        return makeIconSvg(
          ['circle', { cx: 12, cy: 12, r: 8 }],
          ['path', { d: 'm6 18 12-12' }]
        );
      }
      if (effect.value.includes('electric')) {
        return makeIconSvg(['path', { d: 'M13 2 5 13h6l-1 9 9-12h-6l1-8Z' }]);
      }
      if (effect.value.includes('cosmos') || effect.value.includes('rainbow') || effect.value.includes('holo')) {
        return makeIconSvg(
          ['circle', { cx: 12, cy: 12, r: 7 }],
          ['path', { d: 'M12 2v3m0 14v3M2 12h3m14 0h3' }],
          ['path', { d: 'm9 12 2 2 4-5' }]
        );
      }
      if (effect.value.includes('rare') || effect.value.includes('max')) {
        return makeIconSvg(
          ['path', { d: 'm4 8 4-4h8l4 4-8 12L4 8Z' }],
          ['path', { d: 'M4 8h16M8 4l4 16 4-16' }]
        );
      }
      if (effect.value.includes('full-art') || effect.value.includes('gallery')) {
        return makeIconSvg(
          ['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2 }],
          ['path', { d: 'm8 16 3-4 2 2 3-5 2 7' }],
          ['path', { d: 'm9 7 1 1 2-2' }]
        );
      }
      return makeIconSvg(
        ['path', { d: 'm12 2 2.4 6.2L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.8L12 2Z' }],
        ['circle', { cx: 12, cy: 11, r: 2 }]
      );
    };
    const holoSelect = h('div', {
      class: 'holo-icon-choice-row',
      role: 'group',
      'aria-label': 'Holográfico'
    }, ...T.HOLO_EFFECTS.map(effect => h('button', {
      type: 'button',
      class: 'editor-icon-choice-button holo-effect-button' + (m.holoEffect === effect.value ? ' active' : ''),
      'aria-label': effect.label,
      'aria-pressed': String(m.holoEffect === effect.value),
      'data-tooltip': effect.label,
      onpointerenter: () => {
        applyHoloPreview(thumbCard.card, effect.value);
        applyHoloPreview(backCardMock, effect.value, true);
      },
      onpointerleave: event => {
        if (!event.currentTarget.matches(':focus')) {
          applyHoloPreview(thumbCard.card, m.holoEffect);
          applyHoloPreview(backCardMock, m.holoEffect, true);
        }
      },
      onfocus: () => {
        applyHoloPreview(thumbCard.card, effect.value);
        applyHoloPreview(backCardMock, effect.value, true);
      },
      onblur: event => {
        if (!event.currentTarget.matches(':hover')) {
          applyHoloPreview(thumbCard.card, m.holoEffect);
          applyHoloPreview(backCardMock, m.holoEffect, true);
        }
      },
      onclick: () => {
        m.holoEffect = effect.value;
        m.premium = effect.value !== 'none';
        refresh();
      }
    }, holoEffectIcon(effect))));

    const selectedFramePattern = () => T.FRAME_PATTERNS.find(pattern => pattern.value === m.framePattern) || T.FRAME_PATTERNS[0];
    const showPatternPreview = pattern => {
      const replaceFrame = (card, includeBaseFrame) => {
        const currentFrame = Array.from(card.children).find(child => child.classList.contains('marco'));
        if (pattern.value === 'none' && !includeBaseFrame) {
          if (currentFrame) currentFrame.remove();
          return;
        }
        const frame = T.marco(pattern.value);
        if (currentFrame) currentFrame.replaceWith(frame);
        else {
          const overlay = Array.from(card.children).find(child => child.classList.contains('vedge'));
          if (overlay) card.insertBefore(frame, overlay);
          else card.append(frame);
        }
      };
      replaceFrame(thumbCard.card, true);
      replaceFrame(backCardMock, false);
    };
    const patternIconOptions = h('div', {
      class: 'pattern-icon-choice-row',
      role: 'group',
      'aria-label': 'Diseño'
    }, ...T.FRAME_PATTERNS.map(pattern => {
      const icon = pattern.src
        ? h('img', { src: pattern.src, alt: '', 'aria-hidden': 'true' })
        : makeIconSvg(
          ['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2 }],
          ['path', { d: 'm7 17 10-10' }]
        );
      return h('button', {
        type: 'button',
        class: 'editor-icon-choice-button pattern-icon-button' + (m.framePattern === pattern.value ? ' active' : ''),
        'aria-label': pattern.label,
        'aria-pressed': String(m.framePattern === pattern.value),
        'data-tooltip': pattern.label,
        onpointerenter: () => showPatternPreview(pattern),
        onpointerleave: event => {
          if (!event.currentTarget.matches(':focus')) showPatternPreview(selectedFramePattern());
        },
        onfocus: () => showPatternPreview(pattern),
        onblur: event => {
          if (!event.currentTarget.matches(':hover')) showPatternPreview(selectedFramePattern());
        },
        onclick: () => { m.framePattern = pattern.value; refresh(); }
      }, h('span', { class: 'pattern-icon-thumbnail' }, icon));
    }));
    const framePatternSelect = h('div', { class: 'pattern-icon-picker' }, patternIconOptions);
    showPatternPreview(selectedFramePattern());

    const delanteSwitch = createSwitch('DELANTE', 'delante', m.framePatternPos === 'front', val => {
        m.framePatternPos = val ? 'front' : (m.framePatternPos === 'front' ? 'none' : m.framePatternPos);
        refresh();
    });

    const detrasSwitch = createSwitch('DETRÁS', 'detras', m.framePatternPos === 'back', val => {
        m.framePatternPos = val ? 'back' : (m.framePatternPos === 'back' ? 'none' : m.framePatternPos);
        refresh();
    });

    const statusGalleryFields = h('div', { class: 'editor-status-gallery-grid' },
      h('div', { class: 'fld editor-option-card state-section' }, h('label', null, 'ESTADO'), stateSelect),
      h('div', { class: 'fld editor-option-card gallery-section' }, h('label', null, 'GALERÍA'), galSelect)
    );
    const effectPatternFields = h('div', { class: 'editor-lower-options-grid' },
      h('div', { class: 'fld editor-option-card holo-section' }, h('label', null, 'HOLOGRÁFICO'), holoSelect),
      h('div', { class: 'fld editor-option-card design-section' }, h('label', null, 'DISEÑO'), framePatternSelect)
    );
    const optionFields = h('div', { class: 'editor-right-option-groups' },
      statusGalleryFields,
      effectPatternFields
    );

    const colRight = h('div', { class: 'col-right' },
      h('div', { class: 'fld' }, createEditorSection('CATEGORÍAS (SELECCIÓN MÚLTIPLE)', catPillsRow, 'category-card-section')),
      h('div', { class: 'fld' }, createEditorSection('TAMAÑO DE PAPEL', paperSelect, 'paper-card-section')),
      optionFields
    );

    // -------------------------------------------------------------
    // 3. SECCIÓN TÉCNICAS (CON PERSPECTIVA Y NODOS)
    // -------------------------------------------------------------
    const defaultTechs = ['Circulismo', 'Puntillismo', 'Rayado', 'Superposición', 'Achurado', 'Esfumado', 'Trama', 'Difumado', 'PERSPECTIVA', 'ESGRAFIADO'];
    const currentTechs = Array.isArray(m.techs) ? m.techs : [];
    const selectableTechs = uniqueTechniques(currentTechs.filter(tech => !isRetiredTechnique(tech)));
    const allTechList = uniqueTechniques([...defaultTechs, ...selectableTechs]);
    const totalNodes = allTechList.length;

    const ns = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const svgLines = ns('svg');
    svgLines.setAttribute('class', 'tech-lines-svg');
    svgLines.setAttribute('viewBox', '0 0 100 100');
    svgLines.setAttribute('preserveAspectRatio', 'none');

    const nodesWrap = h('div', { class: 'tech-nodes-wrap' });
    const techniqueIconShapes = [
      [/circul/i, [['circle', { cx: 12, cy: 12, r: 7.5 }], ['circle', { cx: 12, cy: 12, r: 3.2 }]]],
      [/puntill/i, [['circle', { cx: 6, cy: 7, r: 1 }], ['circle', { cx: 12, cy: 6, r: 1 }], ['circle', { cx: 18, cy: 8, r: 1 }], ['circle', { cx: 8, cy: 13, r: 1 }], ['circle', { cx: 15, cy: 13, r: 1 }], ['circle', { cx: 6, cy: 19, r: 1 }], ['circle', { cx: 12, cy: 18, r: 1 }], ['circle', { cx: 18, cy: 19, r: 1 }]]],
      [/rayad/i, [['path', { d: 'M5 5h14M5 9h14M5 13h14M5 17h14M5 21h14' }]]],
      [/superpos/i, [['path', { d: 'M5 7h10v12H5z' }], ['path', { d: 'M9 4h10v12' }]]],
      [/achur/i, [['path', { d: 'm4 18 12-12M8 20 20 8M3 13 13 3M12 21l9-9' }]]],
      [/esfum|difum/i, [['circle', { cx: 12, cy: 12, r: 8 }], ['path', { d: 'M7 14c2-5 8-5 10 0M9 17c2-2 4-2 6 0' }]]],
      [/trama/i, [['path', { d: 'M5 5h14v14H5zM10 5v14M15 5v14M5 10h14M5 15h14' }]]],
      [/garab/i, [['path', { d: 'M4 7c4-5 4 9 8 4s4-7 8-4M4 17c3 5 5-7 9-3s4 6 7 2' }]]],
      [/esgraf/i, [['path', { d: 'M5 5h14v14H5zM8 8l8 8M8 12l4 4M12 8l4 4' }]]],
      [/escalon/i, [['path', { d: 'M4 19h4v-4h4v-4h4V7h4' }]]],
      [/perspect/i, [['path', { d: 'M4 5h16v14H4zM4 5l8 7 8-7M12 12v7' }]]]
    ];
    const techniqueIcon = name => {
      const match = techniqueIconShapes.find(([pattern]) => pattern.test(name));
      const shapes = match ? match[1] : [['path', { d: 'M5 12h14M12 5v14M7 7l10 10M17 7 7 17' }]];
      const icon = makeIconSvg(...shapes);
      icon.classList.remove('category-icon-svg');
      icon.classList.add('tech-node-icon');
      return icon;
    };

    const centerNode = h('div', { class: 'tech-center-node' },
      h('span', { class: 'tech-center-star' }, '✦'),
      h('span', { class: 'tech-center-label' }, 'TÉCNICA')
    );

    allTechList.forEach((techName, idx) => {
      const angle = (-90 + (idx * 360 / totalNodes)) * (Math.PI / 180);
      const xPct = 50 + 30 * Math.cos(angle);
      const yPct = 50 + 33 * Math.sin(angle);

      const key = techniqueKey(techName);
      const displayTechName = techName.toUpperCase();
      const isActive = selectableTechs.some(tech => techniqueKey(tech) === key);

      if (isActive) {
        const dx = xPct - 50, dy = yPct - 50;
        const controlX = (50 + xPct) / 2 - dy * 0.12;
        const controlY = (50 + yPct) / 2 + dx * 0.12;
        const line = ns('path');
        line.setAttribute('d', `M50 50 Q${controlX.toFixed(2)} ${controlY.toFixed(2)} ${xPct.toFixed(2)} ${yPct.toFixed(2)}`);
        line.setAttribute('class', 'tech-link-line active');
        line.setAttribute('vector-effect', 'non-scaling-stroke');
        svgLines.append(line);
      }

      const nodeBtn = h('button', {
        type: 'button',
        class: 'radial-node-btn' + (isActive ? ' active' : ''),
        style: `left:${xPct.toFixed(1)}%; top:${yPct.toFixed(1)}%;`,
        'aria-label': displayTechName,
        'aria-pressed': String(isActive),
        onclick: () => {
          const techs = Array.isArray(m.techs) ? m.techs : [];
          m.techs = isActive
            ? techs.filter(tech => techniqueKey(tech) !== key)
            : [...techs, techName];
          refresh();
        }
      },
        h('span', { class: 'radial-node-icon' }, techniqueIcon(techName)),
        h('span', { class: 'radial-node-label' }, displayTechName)
      );

      nodesWrap.append(nodeBtn);
    });

    const radialCanvas = h('div', { class: 'tech-radial-container' },
      svgLines,
      centerNode,
      nodesWrap
    );

    const techSection = h('div', { class: 'tech-section-half' },
      createEditorSection('TÉCNICAS',
        h('div', { class: 'tech-box-pro' },
          h('div', { class: 'tech-header-pro' },
            h('div', { style: 'display:flex; gap:12px; align-items:center;' },
              h('span', { class: 'badge-cyan-pro' }, selectableTechs.length + ' nodos conectados'),
              h('button', {
                type: 'button',
                class: 'btn-link-pro',
                onclick: () => {
                  m.techs = (Array.isArray(m.techs) ? m.techs : []).filter(isRetiredTechnique);
                  refresh();
                }
              }, 'Desconectar todos')
            )
          ),
          radialCanvas
        ),
        'tech-card-section'
      )
    );

    // -------------------------------------------------------------
    // 4. SECCIÓN TONOS | FAMILIAS | CÓDIGOS
    // -------------------------------------------------------------
    const materialData = {
      "Grafito y Lápices": {
        presetName: "LÁPIZ",
        icon: "✏️",
        options: ["2H", "H", "HB", "B", "2B", "4B", "6B", "8B", "10B", "12B"]
      },
      "Carboncillos": {
        presetName: "CARBONCILLO",
        icon: "🖤",
        options: ["2-4 mm", "3-6 mm", "5-7 mm", "7-9 mm", "10-12 mm", "12-14 mm"]
      },
      "Estilógrafos": {
        presetName: "ESTILÓGRAFO",
        icon: "🖊️",
        options: [
          "003: 0.15 mm", "005: 0.20 mm", "01: 0.25 mm", "02: 0.30 mm", 
          "03: 0.35 mm", "04: 0.40 mm", "05: 0.45 mm", "08: 0.50 mm", 
          "10: 0.60 mm", "12: 0.70 mm"
        ]
      },
      "Lápices de Colores": {
        presetName: "COLORES",
        icon: "🎨",
        colors: ["NEGRO", "BLANCO", "ROJO", "VERDE", "AZUL", "ROSA", "AMARILLO", "CAFE", "NARANJA", "MAGENTA"],
        shades: {
          "NEGRO": ["NEGRO (Base)", "Negro carbón", "Negro humo", "Negro intenso"],
          "BLANCO": ["BLANCO (Base)", "Blanco puro", "Blanco tiza", "Blanco titanio"],
          "ROJO": ["ROJO (Base)", "Rojo carmín", "Rojo escarlata", "Rojo bermellón"],
          "VERDE": ["VERDE (Base)", "Verde esmeralda", "Verde oliva", "Verde bosque"],
          "AZUL": ["AZUL (Base)", "Azul cobalto", "Azul ultramar", "Azul marino"],
          "ROSA": ["ROSA (Base)", "Rosa chicle", "Rosa pastel", "Rosa magenta"],
          "AMARILLO": ["AMARILLO (Base)", "Amarillo limón", "Amarillo oro", "Amarillo ocre"],
          "CAFE": ["CAFE (Base)", "Siena tostada", "Sombra tostada", "Marrón chocolate"],
          "NARANJA": ["NARANJA (Base)", "Naranja neón", "Naranja calabaza", "Naranja coral"],
          "MAGENTA": ["MAGENTA (Base)", "Magenta puro", "Magenta violáceo", "Magenta fucsia"]
        }
      },
      "Bolígrafos": {
        presetName: "BOLÍGRAFO",
        icon: "✒️",
        colors: ["NEGRO", "BLANCO", "ROJO", "VERDE", "AZUL", "ROSA", "AMARILLO", "CAFE", "NARANJA", "MAGENTA"],
        shades: {
          "NEGRO": ["NEGRO (Base)", "Negro carbón", "Negro humo", "Negro intenso"],
          "BLANCO": ["BLANCO (Base)", "Blanco puro", "Blanco tiza", "Blanco titanio"],
          "ROJO": ["ROJO (Base)", "Rojo carmín", "Rojo escarlata", "Rojo bermellón"],
          "VERDE": ["VERDE (Base)", "Verde esmeralda", "Verde oliva", "Verde bosque"],
          "AZUL": ["AZUL (Base)", "Azul cobalto", "Azul ultramar", "Azul marino"],
          "ROSA": ["ROSA (Base)", "Rosa chicle", "Rosa pastel", "Rosa magenta"],
          "AMARILLO": ["AMARILLO (Base)", "Amarillo limón", "Amarillo oro", "Amarillo ocre"],
          "CAFE": ["CAFE (Base)", "Siena tostada", "Sombra tostada", "Marrón chocolate"],
          "NARANJA": ["NARANJA (Base)", "Naranja neón", "Naranja calabaza", "Naranja coral"],
          "MAGENTA": ["MAGENTA (Base)", "Magenta puro", "Magenta violáceo", "Magenta fucsia"]
        }
      },
      "Marcadores": {
        presetName: "MARCADORES",
        icon: "🖍️",
        colors: ["NEGRO", "BLANCO", "ROJO", "VERDE", "AZUL", "ROSA", "AMARILLO", "CAFE", "NARANJA", "MAGENTA"],
        shades: {
          "NEGRO": ["NEGRO (Base)", "Negro carbón", "Negro humo", "Negro intenso"],
          "BLANCO": ["BLANCO (Base)", "Blanco puro", "Blanco tiza", "Blanco titanio"],
          "ROJO": ["ROJO (Base)", "Rojo carmín", "Rojo escarlata", "Rojo bermellón"],
          "VERDE": ["VERDE (Base)", "Verde esmeralda", "Verde oliva", "Verde bosque"],
          "AZUL": ["AZUL (Base)", "Azul cobalto", "Azul ultramar", "Azul marino"],
          "ROSA": ["ROSA (Base)", "Rosa chicle", "Rosa pastel", "Rosa magenta"],
          "AMARILLO": ["AMARILLO (Base)", "Amarillo limón", "Amarillo oro", "Amarillo ocre"],
          "CAFE": ["CAFE (Base)", "Siena tostada", "Sombra tostada", "Marrón chocolate"],
          "NARANJA": ["NARANJA (Base)", "Naranja neón", "Naranja calabaza", "Naranja coral"],
          "MAGENTA": ["MAGENTA (Base)", "Magenta puro", "Magenta violáceo", "Magenta fucsia"]
        }
      },
      "Técnica mixta": {
        presetName: "TÉCNICA MIXTA",
        icon: "🎨",
        options: ["Acuarela", "Acrílico", "Óleo", "Tinta china", "Pastel", "Gouache"]
      }
    };

    const getCatConfig = (catName) => {
      if (!catName) return null;
      const target = normMat(catName);
      for (const key in materialData) {
        if (normMat(key) === target) return materialData[key];
      }
      return null;
    };

    const activeCats = m.cats && m.cats.length ? m.cats : (m.category ? [m.category] : []);
    let subOptionsSections = [];

    activeCats.forEach(catName => {
      const catConfig = getCatConfig(catName);
      if (!catConfig) return;

      if (catConfig.options) {
        subOptionsSections.push(
          h('div', { class: 'mat-sub-options-box', style: 'margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;' },
            h('div', { class: 'mat-sub-title' }, (catName || '').toUpperCase() + ' · OPCIONES / MEDIDAS'),
            h('div', { class: 'mat-sub-pills-row' },
              ...catConfig.options.map(opt => {
                const isActive = (m.materials || []).some(x => normMat(x) === normMat(opt));
                return h('button', {
                  type: 'button',
                  class: 'sub-option-pill' + (isActive ? ' active' : ''),
                  onclick: (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!Array.isArray(m.materials)) m.materials = [];
                    const idx = m.materials.findIndex(x => normMat(x) === normMat(opt));
                    if (idx >= 0) {
                      m.materials.splice(idx, 1);
                    } else {
                      m.materials.push(opt);
                    }
                    refresh();
                  }
                }, opt);
              })
            )
          )
        );
      } else if (catConfig.colors) {
        if (!selectedColorSub[catName]) selectedColorSub[catName] = catConfig.colors[0];
        const activeColSub = selectedColorSub[catName];

        const colorPills = catConfig.colors.map(col => {
          const isColSelected = activeColSub === col;
          const hasInMat = (m.materials || []).some(x => normMat(x).includes(normMat(col)));
          return h('button', {
            type: 'button',
            class: 'sub-option-pill' + (isColSelected ? ' active' : '') + (hasInMat ? ' selected' : ''),
            onclick: (e) => {
              e.preventDefault();
              e.stopPropagation();
              selectedColorSub[catName] = col;
              refresh();
            }
          }, col + ' •');
        });

        const currentShades = (catConfig.shades && catConfig.shades[activeColSub]) ? catConfig.shades[activeColSub] : [activeColSub];

        const shadePills = currentShades.map(sh => {
          const isActive = (m.materials || []).some(x => normMat(x) === normMat(sh));
          return h('button', {
            type: 'button',
            class: 'sub-option-pill' + (isActive ? ' active' : ''),
            onclick: (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!Array.isArray(m.materials)) m.materials = [];
              const idx = m.materials.findIndex(x => normMat(x) === normMat(sh));
              if (idx >= 0) {
                m.materials.splice(idx, 1);
              } else {
                m.materials.push(sh);
              }
              refresh();
            }
          }, sh);
        });

        subOptionsSections.push(
          h('div', { class: 'mat-sub-options-box', style: 'margin-bottom:12px; border-bottom:1px solid rgba(255,255,255,0.08); padding-bottom:10px;' },
            h('div', { class: 'mat-sub-title' }, (catName || '').toUpperCase() + ' · COLORES'),
            h('div', { class: 'mat-sub-pills-row' }, ...colorPills),
            h('div', { class: 'mat-sub-title', style: 'margin-top:8px;' }, activeColSub + ' · TONALIDADES'),
            h('div', { class: 'mat-sub-pills-row' }, ...shadePills)
          )
        );
      }
    });

    const activeTagsBox = h('div', { class: 'mat-active-tags-box' },
      (m.materials && m.materials.length)
        ? m.materials.map(mat => h('span', { class: 'chip-mat-pro' },
            mat,
            h('b', { 
              onclick: e => { 
                e.stopPropagation(); 
                m.materials = m.materials.filter(x => normMat(x) !== normMat(mat)); 
                refresh(); 
              } 
            }, '×')
          ))
        : h('span', { style: 'font-size:12px; color:#94a3b8; font-style:italic;' }, 'Sin elementos seleccionados')
    );

    const matInput = h('input', {
      type: 'text',
      placeholder: 'Otro material personalizado... (Enter o botón)'
    });

    const addMat = () => {
      const val = matInput.value.trim();
      if (val && !m.materials.some(x => normMat(x) === normMat(val))) {
        m.materials.push(val);
        matInput.value = '';
        refresh();
      }
    };

    matInput.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); addMat(); }
    };

    const addMatBtn = h('button', {
      type: 'button',
      class: 'btn-add-pro',
      onclick: (e) => {
        e.preventDefault();
        addMat();
      }
    }, '+ Agregar');

    const matSection = h('div', { class: 'tone-section-half' },
      createEditorSection('TONOS | FAMILIAS | CÓDIGOS',
        h('div', { class: 'mat-box-pro' },
          (subOptionsSections && subOptionsSections.length) ? h('div', null, ...subOptionsSections) : h('div', { style: 'font-size:12px; color:#64748b; font-style:italic; padding:6px 0;' }, 'Selecciona una o más CATEGORÍAS arriba para desplegar sus tonalidades u opciones correspondientes.'),
          activeTagsBox,
          h('div', { class: 'add-mat-row-pro' }, matInput, addMatBtn)
        ),
        'tone-card-section'
      )
    );

    // -------------------------------------------------------------
    // 5. SECCIÓN HISTORIA
    // -------------------------------------------------------------
    const historySection = null;

    // -------------------------------------------------------------
    // 6. SECCIÓN PALETA DE COLORES
    // -------------------------------------------------------------
    const palContainer = h('div', { class: 'pal-swatches-grid' });
    const paletteExtractButton = h('button', {
      type: 'button',
      class: 'btn-extract-pro',
      'aria-label': 'Extraer paleta de imagen',
      'data-tooltip': 'Extraer de imagen',
      title: 'Extraer de imagen',
      onclick: async e => {
        if (!m.img) { toast('Introduce primero la URL de la imagen.'); return; }
        const button = e.currentTarget;
        button.disabled = true;
        try {
          const extracted = await T.extraerPaleta(m.img);
          if (extracted && extracted.length) {
            m.palette = extracted.map(x => typeof x === 'string' ? x : x.c);
            refresh();
          } else {
            toast('No se pudo extraer paleta de esta URL.');
          }
        } finally {
          button.disabled = false;
        }
      }
    }, makeIconSvg(
      ['path', { d: 'M12 3v11m-4-4 4 4 4-4' }],
      ['path', { d: 'M5 17v4h14v-4' }]
    ));
    const renderPal = () => {
      const swatches = (m.palette || []).map((c, i) => {
        const hexVal = typeof c === 'string' ? c : (c.c || '#ffffff');
        return h('div', { class: 'swatch-box-pro' },
          h('span', { class: 'swatch-color-pro', style: 'background:' + hexVal }),
          h('input', { 
            type: 'text', 
            value: hexVal, 
            oninput: e => {
              const val = e.target.value;
              if (typeof m.palette[i] === 'string') m.palette[i] = val; 
              else m.palette[i].c = val;
              syncBackPreview();
            } 
          }),
          h('b', { onclick: () => { m.palette.splice(i, 1); refresh(); } }, '×')
        );
      });

      const addColorButton = h('button', {
        type: 'button', 
        class: 'btn-add-color-pro', 
        onclick: () => { m.palette.push('#ffffff'); refresh(); } 
      }, '+ COLOR');

      palContainer.replaceChildren(
        ...swatches,
        h('div', { class: 'palette-add-actions' }, paletteExtractButton, addColorButton)
      );
    };
    renderPal();

    const presetsRowCol = h('div', { class: 'presets-row-pro' },
      h('span', null, 'Presets:'),
      ...[
        { name: 'Cyan Neon', palette: ['#0ea5e9', '#06b6d4', '#38bdf8', '#0284c7'] },
        { name: 'Matrix', palette: ['#15803d', '#22c55e', '#4ade80', '#166534'] },
        { name: 'Synthwave', palette: ['#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e'] },
        { name: 'Solar', palette: ['#f59e0b', '#d97706', '#fef08a', '#ea580c'] },
        { name: 'Void', palette: ['#0f172a', '#334155', '#475569', '#64748b'] }
      ].map(p => h('button', {
        type: 'button',
        class: 'btn-preset-pro',
        onclick: () => { m.palette = [...p.palette]; refresh(); }
      }, p.name))
    );

    const paletteSection = createEditorSection('PALETA DE COLORES',
      h('div', { class: 'fld' },
        palContainer,
        presetsRowCol,
        h('small', { class: 'sub-info-text' }, 'Haz clic en los colores para editar o añade nuevos tonos.')
      ),
      'palette-section-half palette-card-section'
    );

    syncBackPreview = () => {
      const categories = m.cats && m.cats.length ? m.cats : (m.category ? [m.category] : []);
      const techniques = Array.isArray(m.techs) ? m.techs : [];
      const materials = Array.isArray(m.materials) ? m.materials : [];
      const palette = Array.isArray(m.palette) ? m.palette : [];
      const paletteColors = palette.map(color => {
        const value = typeof color === 'string' ? color : (color && color.c) || '';
        return /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) ? value : '#ffffff';
      });
      backPreviewParts.forEach(updateBackPreviewPart);
      const detailRows = [
        ['Título', m.title || 'Sin título'],
        ['Año', m.year || 'Sin definir'],
        ['Estado', m.state || 'Sin definir'],
        ['Categorías', categories.join(' · ') || 'Sin seleccionar'],
        ['Técnicas', techniques.join(' · ') || 'Sin seleccionar'],
        ['Materiales', materials.join(' · ') || 'Sin seleccionar'],
        ['Tipo de papel', m.paper || 'Sin seleccionar'],
        ['Galería', m.gallery || 'Sin seleccionar'],
        ['Paleta', paletteColors.join(' · ') || 'Sin colores']
      ];

      backPreviewDetails.replaceChildren(
        h('div', { class: 'tag-row-pro' },
          h('span', { class: 'tag-blue-pro' }, 'CONTENIDO'),
          h('span', { class: 'status-green-pro' }, '• Vista previa dinámica')
        ),
        ...detailRows.map(([label, value]) =>
          h('p', { class: 'back-info-item' }, h('b', null, label), h('span', null, value))
        )
      );
    };
    syncBackPreview();

    return h('div', { class: 'modal-body-content' },
      h('div', { class: 'editor-grid-top' }, colLeft, colRight),
      h('div', { class: 'editor-tech-tone-row' }, techSection, matSection, paletteSection)
    );
  };

  const saveBtn = h('button', { 
    type: 'button', 
    class: 'btn main', 
    onclick: () => {
      if (!m.title.trim()) { toast('Por favor introduce el título de la obra.'); return; }
      if (orig) {
        const idx = T.DB.works.findIndex(x => x.id === orig.id);
        if (idx < 0) {
          toast('No se encontró la obra en la galería. Actualiza la página e inténtalo de nuevo.');
          return;
        }
        Object.assign(T.DB.works[idx], m);
      } else {
        m.id = 'work-' + Date.now();
        T.DB.works.unshift(m);
      }
      if (m.galleryCover) {
        const selectedGallery = String(m.gallery || 'GALERÍA I').trim().toUpperCase();
        T.DB.works.forEach(work => {
          const workGallery = String(work.gallery || 'GALERÍA I').trim().toUpperCase();
          if (work.id !== m.id && workGallery === selectedGallery) work.galleryCover = false;
        });
      }
      T.persist();
      md.close();
      T.render();
      toast('Obra guardada correctamente.');
    } 
  }, 'GUARDAR');

  const cancelBtn = h('button', { 
    type: 'button', 
    class: 'btn', 
    onclick: () => md.close() 
  }, 'CANCELAR');

  const delBtn = orig ? h('button', { 
    type: 'button', 
    class: 'btn danger', 
    onclick: () => {
      T.DB.works = T.DB.works.filter(x => x.id !== orig.id);
      T.persist();
      md.close();
      T.render();
      toast('Obra eliminada.');
    } 
  }, 'ELIMINAR') : null;

  const resetPwBtn = orig ? h('button', { 
    type: 'button', 
    class: 'btn danger', 
    onclick: () => {
      resetPassword();
      md.close();
    } 
  }, 'RESET ADMIN') : null;

  md = modal({
    title: isNew ? 'SUBIR OBRA' : 'EDITAR OBRA',
    wide: true,
    body: [renderLayout()],
    actions: [delBtn, resetPwBtn, cancelBtn, saveBtn].filter(Boolean)
  });
}

T.editor = editor;
window.openAdminLogin = promptLogin;

document.addEventListener('click', event => {
  const trigger = event.target instanceof Element ? event.target.closest('[data-edit-work-id]') : null;
  if (!trigger) return;
  event.preventDefault();
  event.stopPropagation();

  if (!T.admin) {
    promptLogin();
    return;
  }

  const workId = trigger.getAttribute('data-edit-work-id');
  const work = T.DB.works.find(item => item.id === workId);
  if (!work) {
    toast('La obra seleccionada ya no está disponible. Actualiza la galería e inténtalo de nuevo.');
    T.render();
    return;
  }
  T.editor(work);
});

document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem(T.SS) === '1') enterAdmin();
  const yr = document.getElementById('yr');
  if (yr) {
    yr.style.cursor = 'pointer';
    yr.style.userSelect = 'none';
    yr.title = 'Acceso Administrador';
    yr.addEventListener('click', (e) => {
      e.preventDefault();
      promptLogin();
    });
  }
});

addEventListener('keydown', e => {
  // Cambio a Alt + A para evitar conflictos con busqueda del sistema
  if (e.altKey && e.code === 'KeyA') {
    e.preventDefault();
    T.admin ? exitAdmin() : promptLogin();
  }
}, true);

})(window.TCG);
