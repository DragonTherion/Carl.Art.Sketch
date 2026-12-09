require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '60mb' }));
app.use(express.static(path.join(__dirname, '.'), {
  setHeaders(res, fp) {
    /* evitar caché de obras.json para que el público vea siempre lo último */
    if (fp.endsWith('obras.json') || fp.endsWith('opciones.json')) res.setHeader('Cache-Control', 'no-store');
  }
}));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: (process.env.DATABASE_URL && process.env.DATABASE_URL.includes('localhost')) ? false : { rejectUnauthorized: false }
});

/* ---------- utilidades de mapeo fila -> obra ---------- */
function rowToWork(w) {
  return {
    id: w.id, title: w.title, desc: w.desc, img: w.img,
    year: w.year || '', paper: w.paper || '',
    cats: Array.isArray(w.cats) ? w.cats : (typeof w.cats === 'string' ? JSON.parse(w.cats || '[]') : []),
    techs: Array.isArray(w.techs) ? w.techs : (typeof w.techs === 'string' ? JSON.parse(w.techs || '[]') : []),
    palette: Array.isArray(w.palette) ? w.palette : (typeof w.palette === 'string' ? JSON.parse(w.palette || '[]') : []),
    file: w.file || '', num: w.num || '', copy: w.copy || '', dim: w.dim || '',
    kb: Number(w.kb) || 0,
    insignia: w.insignia === 'dorada' ? 'dorada' : 'normal',
    holoEffect: w.holo_effect || (w.premium ? 'classic' : 'none'),
    framePattern: w.frame_pattern || 'none',
    premium: !!w.premium, fit: w.fit === 'contain' ? 'contain' : 'cover',
    created: Number(w.created) || Date.now(),
    gallery: w.gallery || 'GALERÍA I', category: w.category || '',
    technique: w.technique || '', materials: w.materials || '',
    galleryCover: !!w.gallery_cover
  };
}

const WORKS_COLS = 'id, title, "desc", img, year, paper, cats, techs, palette, file, num, copy, dim, kb, insignia, premium, holo_effect, fit, created, frame_pattern, gallery, category, technique, materials, gallery_cover';
const WORKS_PH = '($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)';
function workParams(w) {
  return [
    String(w.id).slice(0, 40), String(w.title || '').slice(0, 200), String(w.desc || '').slice(0, 2000),
    String(w.img || ''), String(w.year || '').slice(0, 12), String(w.paper || '').slice(0, 120),
    JSON.stringify(Array.isArray(w.cats) ? w.cats : []),
    JSON.stringify(Array.isArray(w.techs) ? w.techs : []),
    JSON.stringify(Array.isArray(w.palette) ? w.palette : []),
    String(w.file || '').slice(0, 160), String(w.num || '').slice(0, 24), String(w.copy || '').slice(0, 200),
    String(w.dim || '').slice(0, 30), Number(w.kb) || 0,
    w.insignia === 'dorada' ? 'dorada' : 'normal', !!w.premium,
    String(w.holoEffect || (w.premium ? 'classic' : 'none')).slice(0, 40),
    w.fit === 'contain' ? 'contain' : 'cover', Number(w.created) || Date.now(),
    String(w.framePattern || 'none').slice(0, 40),
    String(w.gallery || 'GALERÍA I'), String(w.category || ''),
    String(w.technique || ''),
    Array.isArray(w.materials) ? JSON.stringify(w.materials) : String(w.materials || ''),
    !!w.galleryCover
  ];
}

/* TODO: generador de tokens para reseteo de password (simplificado)
   Debido a que el backend no puede leer scripts de frontend, esta función descarga el token
   para que el usuario lo guarde en .env como ADMIN_TOKEN
*/

/* Endpoint para exportar obras directamente al archivo data/obras.json */
app.get('/api/exportWorks', async (req,res) => {
  try {
    const now = Date.now();
    const sRes = await pool.query('SELECT title, sub, copy, updated FROM site_settings LIMIT 1');
    const wRes = await pool.query('SELECT * FROM works ORDER BY created DESC, id ASC');
    const site = sRes.rows[0] || { title: 'CARL ART SKETCHES', sub: '', copy: '', updated: now };
    const works = wRes.rows.map(rowToWork);
    const exportData = {
      updated: now,
      site: { title: site.title, sub: site.sub, copy: site.copy },
      works
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=obras.json');
    res.send(JSON.stringify(exportData, null, 2));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al exportar obras' });
  }
});

/* ---------- crear tablas + importar data/obras.json la primera vez ---------- */
async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'CARL ART SKETCHES',
      sub TEXT NOT NULL DEFAULT '',
      copy TEXT NOT NULL DEFAULT '',
      updated BIGINT NOT NULL DEFAULT 0,
      gallery_ordering JSONB NOT NULL DEFAULT '{}'
    );
    CREATE TABLE IF NOT EXISTS admin_auth (
      id SERIAL PRIMARY KEY,
      algorithm TEXT NOT NULL DEFAULT 'bcrypt',
      password_hash TEXT NOT NULL,
      salt TEXT,
      it INT
    );
    CREATE TABLE IF NOT EXISTS works (
      id VARCHAR(40) PRIMARY KEY,
      title TEXT, "desc" TEXT, img TEXT,
      year VARCHAR(12), paper TEXT,
      cats JSONB NOT NULL DEFAULT '[]',
      techs JSONB NOT NULL DEFAULT '[]',
      palette JSONB NOT NULL DEFAULT '[]',
      file VARCHAR(160), num VARCHAR(24), copy TEXT,
      dim VARCHAR(30), kb NUMERIC NOT NULL DEFAULT 0,
      insignia VARCHAR(20) NOT NULL DEFAULT 'normal',
      premium BOOLEAN NOT NULL DEFAULT false,
      holo_effect TEXT NOT NULL DEFAULT 'none',
      fit VARCHAR(20) NOT NULL DEFAULT 'cover',
      created BIGINT NOT NULL DEFAULT 0,
      frame_pattern TEXT NOT NULL DEFAULT 'none',
      gallery TEXT NOT NULL DEFAULT 'GALERÍA I',
      category TEXT NOT NULL DEFAULT '',
      technique TEXT NOT NULL DEFAULT '',
      materials TEXT NOT NULL DEFAULT '',
      gallery_cover BOOLEAN NOT NULL DEFAULT false
    );
    CREATE INDEX IF NOT EXISTS idx_works_created ON works (created DESC);
  `);
  await pool.query(`
    ALTER TABLE works ADD COLUMN IF NOT EXISTS holo_effect TEXT;
    UPDATE works SET holo_effect = CASE WHEN premium THEN 'classic' ELSE 'none' END
      WHERE holo_effect IS NULL;
    ALTER TABLE works ALTER COLUMN holo_effect SET DEFAULT 'none';
    ALTER TABLE works ALTER COLUMN holo_effect SET NOT NULL;
    ALTER TABLE works ADD COLUMN IF NOT EXISTS frame_pattern TEXT NOT NULL DEFAULT 'none';
    ALTER TABLE works ADD COLUMN IF NOT EXISTS gallery TEXT NOT NULL DEFAULT 'GALERÍA I';
    ALTER TABLE works ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT '';
    ALTER TABLE works ADD COLUMN IF NOT EXISTS technique TEXT NOT NULL DEFAULT '';
    ALTER TABLE works ADD COLUMN IF NOT EXISTS materials TEXT NOT NULL DEFAULT '';
    ALTER TABLE works ADD COLUMN IF NOT EXISTS gallery_cover BOOLEAN NOT NULL DEFAULT false;
  `);
  await pool.query(`ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS gallery_ordering JSONB NOT NULL DEFAULT '{}'`);

  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM site_settings');
  if (rows[0].n === 0) {
    const obrasPath = path.join(__dirname, 'data', 'obras.json');
    let data = { site: { title: 'CARL ART SKETCHES', sub: '', copy: '' }, works: [] };
    if (fs.existsSync(obrasPath)) {
      try { data = JSON.parse(fs.readFileSync(obrasPath, 'utf8')); } catch (e) { console.error('No se pudo leer data/obras.json:', e.message); }
    }
    await pool.query('INSERT INTO site_settings (title, sub, copy, updated) VALUES ($1,$2,$3,$4)',
      [(data.site && data.site.title) || 'CARL ART SKETCHES', (data.site && data.site.sub) || '', (data.site && data.site.copy) || '', data.updated || Date.now()]);
    const works = Array.isArray(data.works) ? data.works : [];
    for (const w of works) {
      await pool.query(`INSERT INTO works (${WORKS_COLS}) VALUES ${WORKS_PH} ON CONFLICT (id) DO NOTHING`, workParams(w));
    }
    console.log(`Importadas ${works.length} obras desde data/obras.json`);
    console.log('Base de datos inicializada correctamente.');
  }
}

initDB().catch(e => {
  console.error('FATAL: no se pudo inicializar la base de datos.');
  console.error(e.message);
  console.log("Continuando sin initDB...");
});

/* ---- API publica ---- */
app.get('/api/gallery', async (req,res) => {
  try {
    const sRes = await pool.query('SELECT title, sub, copy, updated, gallery_ordering FROM site_settings LIMIT 1');
    const wRes = await pool.query('SELECT * FROM works ORDER BY created DESC, id ASC');
    const site = sRes.rows[0] || { title: 'CARL ART SKETCHES', sub: '', copy: '', updated: Date.now() };
    const works = wRes.rows.map(rowToWork);
    res.json({
      updated: Number(site.updated) || Date.now(),
      site: { title: site.title, sub: site.sub, copy: site.copy },
      galleryOrdering: site.gallery_ordering || {},
      works
    });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error interno del servidor' }); }
});

app.post('/api/gallery', async (req,res) => {
  try {
    const { site, works, galleryOrdering } = req.body || {};
    const now = Date.now();
    const orderingJson = galleryOrdering && typeof galleryOrdering === 'object' && !Array.isArray(galleryOrdering)
      ? JSON.stringify(galleryOrdering)
      : null;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      // Actualizar o crear settings
      const sRes = await client.query('SELECT COUNT(*)::int AS n FROM site_settings');
      if (sRes.rows[0].n === 0) {
        await client.query('INSERT INTO site_settings (title, sub, copy, updated, gallery_ordering) VALUES ($1,$2,$3,$4,COALESCE($5::jsonb,\'{}\'))',
          [(site && site.title) || 'CARL ART SKETCHES', (site && site.sub) || '', (site && site.copy) || '', now, orderingJson]);
      } else {
        await client.query(`UPDATE site_settings
          SET title = COALESCE($1, title), sub = COALESCE($2, sub), copy = COALESCE($3, copy),
            updated = $4, gallery_ordering = COALESCE($5::jsonb, gallery_ordering)`,
          [(site && site.title) || 'CARL ART SKETCHES', (site && site.sub) || '', (site && site.copy) || '', now, orderingJson]);
      }
      // UPSERT obras para evitar BORRADO total
      const list = Array.isArray(works) ? works : [];
      let synced = 0;
      for (const w of list) {
        await client.query(`INSERT INTO works (${WORKS_COLS}) VALUES ${WORKS_PH}
          ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title, "desc" = EXCLUDED."desc", img = EXCLUDED.img, year = EXCLUDED.year,
            paper = EXCLUDED.paper, cats = EXCLUDED.cats, techs = EXCLUDED.techs,
            palette = EXCLUDED.palette, file = EXCLUDED.file, num = EXCLUDED.num,
            copy = EXCLUDED.copy, dim = EXCLUDED.dim, kb = EXCLUDED.kb,
            insignia = EXCLUDED.insignia, premium = EXCLUDED.premium,
            holo_effect = EXCLUDED.holo_effect, fit = EXCLUDED.fit,
            created = EXCLUDED.created, frame_pattern = EXCLUDED.frame_pattern,
            gallery = EXCLUDED.gallery, category = EXCLUDED.category,
            technique = EXCLUDED.technique, materials = EXCLUDED.materials,
            gallery_cover = EXCLUDED.gallery_cover`,
          workParams(w));
        synced++;
      }
      await client.query('COMMIT');
      res.json({ ok: true, updated: now, synced });
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  } catch (err) { console.error(err); res.status(500).json({ error: 'Error al guardar en la base de datos' }); }
});

/* ---- autenticacion de administrador ---- */
// Endpoint para resetear el administrador - devuelve un token que se guarda como ADMIN_TOKEN
app.get('/api/auth/reset', async (req,res) => {
  try {
    const crypto = require('crypto');
    const token = crypto.randomBytes(16).toString('hex') + '-' + Math.floor(Date.now() / 1000);
    const tokenResponse = `=== ADMIN RESET TOKEN ===\nTOKEN=${token}\nEXPIRE=${Math.floor(Date.now() / 1000) + 86400}\n\nIMPORTANTE: Guarda el TOKEN de arriba en tu .env como ADMIN_TOKEN.`;
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename=admin-reset-token.txt');
    res.send(tokenResponse);
  } catch (err) {
    console.error('Error generando token:', err);
    res.status(500).send('Error interno generando el token');
  }
});

/* ----- ADICIONAL: Auth basado en TOKEN (ADMIN_TOKEN) ----- */
function verifyByToken(token) {
  if (!process.env.ADMIN_TOKEN) return false;
  const timestamp = process.env.ADMIN_TOKEN.match(/(\d{10})$/);
  if (!timestamp) return false;
  const tokenTime = parseInt(timestamp[1], 10);
  const now = Math.floor(Date.now() / 1000);
  // Token válido por 24 horas
  return token === process.env.ADMIN_TOKEN && (now - tokenTime) < 86400;
}

const authFailures = new Map();
const AUTH_FAILURE_LIMIT = 5;
const AUTH_FAILURE_WINDOW_MS = 15 * 60 * 1000;

function authClientKey(req) {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function authIsRateLimited(req, res) {
  const key = authClientKey(req);
  const failure = authFailures.get(key);
  const now = Date.now();
  if (!failure || failure.until <= now) {
    if (failure) authFailures.delete(key);
    return false;
  }
  if (failure.count < AUTH_FAILURE_LIMIT) return false;
  res.setHeader('Retry-After', String(Math.ceil((failure.until - now) / 1000)));
  res.status(429).json({ ok: false, error: 'Demasiados intentos. Espera 15 minutos antes de volver a intentarlo.' });
  return true;
}

function recordAuthFailure(req) {
  const key = authClientKey(req);
  const now = Date.now();
  const failure = authFailures.get(key);
  if (!failure || failure.until <= now) {
    authFailures.set(key, { count: 1, until: now + AUTH_FAILURE_WINDOW_MS });
    return;
  }
  failure.count += 1;
}

function clearAuthFailures(req) {
  authFailures.delete(authClientKey(req));
}

async function passwordMatches(auth, password) {
  if (auth.algorithm === 'bcrypt') return bcrypt.compare(password, auth.password_hash);
  const crypto = require('crypto');
  const hash = crypto.pbkdf2Sync(password, auth.salt, auth.it || 310000, 32, 'sha256');
  const storedHash = Buffer.from(auth.password_hash, 'hex');
  return storedHash.length === hash.length && crypto.timingSafeEqual(hash, storedHash);
}

app.post('/api/auth/verify', async (req,res) => {
  try {
    if (authIsRateLimited(req, res)) return;
    const { password, token } = req.body || {};
    // Primero verificar si es auth por token
    if (token) {
      if (verifyByToken(token)) {
        clearAuthFailures(req);
        return res.json({ ok: true });
      }
      recordAuthFailure(req);
      return res.json({ ok: false });
    }

    // Mécanismo original: bcrypt
    if (typeof password !== 'string' || password.length !== 6) {
      return res.status(400).json({ ok: false, error: 'La contraseña debe tener exactamente 6 caracteres.' });
    }
    const { rows } = await pool.query('SELECT * FROM admin_auth LIMIT 1');
    if (!rows.length) {
      /* primera vez: se crea la cuenta de administrador */
      const hash = await bcrypt.hash(password, 10);
      await pool.query('INSERT INTO admin_auth (algorithm, password_hash) VALUES ($1,$2)', ['bcrypt', hash]);
      clearAuthFailures(req);
      return res.json({ ok: true, created: true });
    }
    const a = rows[0];
    const good = await passwordMatches(a, password);
    if (!good) recordAuthFailure(req);
    else clearAuthFailures(req);
    res.json({ ok: good });
  } catch (err) { console.error(err); res.status(500).json({ ok: false }); }
});

app.post('/api/auth/password', async (req,res) => {
  try {
    if (authIsRateLimited(req, res)) return;
    const { currentPassword, password, confirmPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || !currentPassword.length) {
      return res.status(400).json({ ok: false, error: 'Introduce la contraseña actual.' });
    }
    if (typeof password !== 'string' || password.length !== 6) {
      return res.status(400).json({ ok: false, error: 'La nueva contraseña debe tener exactamente 6 caracteres.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ ok: false, error: 'Las contraseñas nuevas no coinciden.' });
    }
    const { rows } = await pool.query('SELECT * FROM admin_auth LIMIT 1');
    if (!rows.length) {
      return res.status(409).json({ ok: false, error: 'No hay una contraseña configurada para cambiar.' });
    }
    if (!await passwordMatches(rows[0], currentPassword)) {
      recordAuthFailure(req);
      return res.status(401).json({ ok: false, error: 'La contraseña actual es incorrecta.' });
    }
    const hash = await bcrypt.hash(password, 10);
    const updated = await pool.query(
      'UPDATE admin_auth SET algorithm = $1, password_hash = $2, salt = NULL, it = NULL WHERE id = $3',
      ['bcrypt', hash, rows[0].id]
    );
    if (!updated.rowCount) {
      return res.status(409).json({ ok: false, error: 'La contraseña cambió en otra solicitud. Inténtalo nuevamente.' });
    }
    clearAuthFailures(req);
    res.json({ ok: true });
  } catch (err) { console.error(err); res.status(500).json({ ok: false }); }
});


const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Carl Art Sketches · servidor online en el puerto ${PORT}`);
});
