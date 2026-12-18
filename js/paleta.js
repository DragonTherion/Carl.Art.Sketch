/* Paleta de colores: se extrae de la imagen (corte por mediana) y se dibuja como una barra horizontal.
   Si la imagen es de otro sitio sin permiso CORS el navegador no deja leer sus píxeles: en ese caso no hay paleta. */
(function (T) {
'use strict';
const { h } = T;
const hex2 = n => n.toString(16).padStart(2, '0');
const paletteCache = new Map();

function cortePorMediana(px, n) {
  const boxes = [px];
  const rango = b => { const mn = [255, 255, 255], mx = [0, 0, 0]; for (const p of b) for (let k = 0; k < 3; k++) { if (p[k] < mn[k]) mn[k] = p[k]; if (p[k] > mx[k]) mx[k] = p[k]; } return mx.map((v, k) => v - mn[k]); };
  while (boxes.length < n) {
    let bi = -1, best = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; const s = Math.max(...rango(b)) * Math.sqrt(b.length); if (s > best) { best = s; bi = i; } });
    if (bi < 0) break;
    const b = boxes[bi], r = rango(b), ch = r.indexOf(Math.max(...r));
    b.sort((p, q) => p[ch] - q[ch]);
    const mid = b.length >> 1; boxes.splice(bi, 1, b.slice(0, mid), b.slice(mid));
  }
  return boxes.filter(b => b.length).map(b => { const m = [0, 0, 0]; for (const p of b) { m[0] += p[0]; m[1] += p[1]; m[2] += p[2]; } return { rgb: m.map(v => v / b.length), n: b.length }; });
}

/* → Promise<[{c:'#rrggbb', p:porcentaje}] | null> */
T.extraerPaleta = function (src, count = 6) {
  return new Promise(resolve => {
    const u = T.safeUrl(src); if (!u) return resolve(null);
    const im = new Image(); if (!u.startsWith('data:')) im.crossOrigin = 'anonymous';
    im.onerror = () => resolve(null);
    im.onload = () => {
      try {
        const w0 = im.naturalWidth || 300, h0 = im.naturalHeight || 300, s = 80 / Math.max(w0, h0);
        const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w0 * s)); cv.height = Math.max(1, Math.round(h0 * s));
        const cx = cv.getContext('2d', { willReadFrequently: true }); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        const d = cx.getImageData(0, 0, cv.width, cv.height).data, px = [];
        for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
        if (!px.length) return resolve(null);
        let cols = cortePorMediana(px, count + 2).sort((a, b) => b.n - a.n);
        /* une colores casi idénticos */
        const out = [];
        for (const c of cols) { const near = out.find(o => Math.hypot(o.rgb[0] - c.rgb[0], o.rgb[1] - c.rgb[1], o.rgb[2] - c.rgb[2]) < 26); if (near) { const t = near.n + c.n; near.rgb = near.rgb.map((v, k) => (v * near.n + c.rgb[k] * c.n) / t); near.n = t; } else out.push({ rgb: c.rgb.slice(), n: c.n }); }
        const top = out.sort((a, b) => b.n - a.n).slice(0, count), tot = top.reduce((a, c) => a + c.n, 0);
        resolve(top.map(c => ({ c: '#' + c.rgb.map(v => hex2(Math.round(v))).join(''), p: Math.max(1, Math.round(c.n / tot * 100)) })));
      } catch (e) { resolve(null); }   /* lienzo "contaminado" (imagen externa sin CORS) */
    };
    im.src = u;
  });
};

function colorInfo(hex, weight) {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex) || weight < 5) return null;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  if (max === 0 || delta / max < .2) return null;
  let hue;
  if (max === r) hue = 60 * (((g - b) / delta) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);
  return { hue: (hue + 360) % 360, weight };
}

function isPencilMedium(metadata) {
  const values = metadata.map(value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
  if (values.some(value => /\blapices de colores\b|\blapiz de color\b/.test(value))) return false;
  return values.some(value => /\b(?:grafito|lapiz|lapices)\b/.test(value));
}

function classifyFrame(palette, metadata) {
  const colors = (palette || []).map(x => colorInfo(x.c, Number(x.p) || 0)).filter(Boolean).sort((a, b) => b.weight - a.weight);
  const hues = [];
  for (const color of colors) {
    if (!hues.some(hue => Math.min(Math.abs(hue - color.hue), 360 - Math.abs(hue - color.hue)) < 35)) hues.push(color.hue);
  }
  if (hues.length > 1) return 'rainbow';
  if (isPencilMedium(metadata)) return 'gray';
  if (!palette) return null;
  if (!colors.length) return 'black';
  return colors[0].hue >= 185 && colors[0].hue <= 260 ? 'blue' : 'gray';
}

T.detectarMarco = function (src, metadata = []) {
  const u = T.safeUrl(src); if (!u) return Promise.resolve(classifyFrame(null, metadata));
  if (!paletteCache.has(u)) paletteCache.set(u, T.extraerPaleta(u));
  return paletteCache.get(u)
    .then(palette => classifyFrame(palette, metadata))
    .catch(err => {
      console.error('Error al detectar marco:', err);
      return classifyFrame(null, metadata);
    });
};

T.detectarMarcoObra = function (work) {
  if (!work) return Promise.resolve(null);
  const metadata = [work.cats, work.techs, work.category, work.technique, work.materials]
    .flatMap(value => Array.isArray(value) ? value : [value])
    .filter(Boolean);
  if (arguments.length > 1) return Promise.resolve(classifyFrame(arguments[1], metadata));
  return T.detectarMarco(work.img, metadata);
};

/* Barra horizontal: cada color ocupa un tramo proporcional a su presencia (con un mínimo para que se vea) */
T.paletaBar = function (pal) {
  const bar = h('div', { class: 'pal', role: 'img', 'aria-label': 'Paleta de colores: ' + pal.map(x => x.c).join(', ') });
  for (const x of pal) bar.append(h('i', { style: `flex:${Math.max(x.p, 7)};background:${x.c}`, title: x.c.toUpperCase() }));
  return bar;
};
})(window.TCG);
