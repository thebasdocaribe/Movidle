/**
 * Importa traits do Quem sou eu pro banco de PRODUÇÃO (Render).
 *
 * 1) Exporte local:  node scripts/export_whoami_traits.mjs
 * 2) No Render → Postgres → Connect → External → External Database URL
 * 3) PowerShell (pasta server/):
 *
 *   $env:TARGET_DATABASE_URL="cole_a_external_url_inteira"
 *   node scripts/import_whoami_traits.mjs
 *
 * Casa por: id → title+year → title_pt+year
 * Só grava _traits (e whoami_pool); não apaga elenco/créditos.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

const BATCH = 80
const MAX_RETRIES = 4

let targetUrl =
  process.env.TARGET_DATABASE_URL || process.env.DATABASE_URL || ''
if (!targetUrl) {
  console.error(
    'Defina TARGET_DATABASE_URL (External URL do Render) e rode de novo.',
  )
  process.exit(1)
}

if (!process.env.TARGET_DATABASE_URL) {
  console.warn(
    'Aviso: usando DATABASE_URL (defina TARGET_DATABASE_URL pro Render).',
  )
}

// Render External exige SSL
if (!/[?&]sslmode=/i.test(targetUrl)) {
  targetUrl += (targetUrl.includes('?') ? '&' : '?') + 'sslmode=require'
}

const inPath =
  process.argv[2] ||
  path.join(__dirname, '../data/whoami_traits_export.json')

if (!fs.existsSync(inPath)) {
  console.error('Arquivo não encontrado:', inPath)
  console.error('Rode antes: node scripts/export_whoami_traits.mjs')
  process.exit(1)
}

const payload = JSON.parse(fs.readFileSync(inPath, 'utf8'))
const list = (payload.movies || []).filter(
  (m) => m.traits && typeof m.traits === 'object',
)
if (!list.length) {
  console.error('Export vazio — no local não há filmes com _traits.')
  process.exit(1)
}

function makePool() {
  return new pg.Pool({
    connectionString: targetUrl,
    ssl: { rejectUnauthorized: false },
    max: 1,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 30_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  })
}

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function isConnError(err) {
  const code = err?.code || ''
  return (
    code === 'ECONNRESET' ||
    code === 'ECONNREFUSED' ||
    code === 'ETIMEDOUT' ||
    code === '57P01' ||
    /ECONNRESET|Connection terminated|server closed/i.test(String(err?.message || ''))
  )
}

async function withRetry(label, fn) {
  let last
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      return await fn()
    } catch (err) {
      last = err
      if (!isConnError(err) || i === MAX_RETRIES - 1) throw err
      const wait = 1500 * (i + 1)
      console.warn(`[retry ${i + 1}/${MAX_RETRIES}] ${label}: ${err.code || err.message} → wait ${wait}ms`)
      await sleep(wait)
    }
  }
  throw last
}

function resolveId(m, byId, byTitleYear, byTitlePtYear, byTitle) {
  if (m.id && byId.has(m.id)) return m.id
  const t = norm(m.title)
  const pt = norm(m.titlePt)
  const y = m.year != null ? String(m.year) : ''
  if (t && y && byTitleYear.has(`${t}|${y}`)) return byTitleYear.get(`${t}|${y}`)
  if (pt && y && byTitlePtYear.has(`${pt}|${y}`)) return byTitlePtYear.get(`${pt}|${y}`)
  if (t && byTitle.has(t)) return byTitle.get(t)
  if (pt && byTitle.has(pt)) return byTitle.get(pt)
  return null
}

console.log(`Carregando ${list.length} traits locais…`)
console.log('Conectando no Render e lendo catálogo remoto…')

let pool = makePool()
let remoteRows
try {
  remoteRows = await withRetry('load remote movies', async () => {
    const { rows } = await pool.query(
      `SELECT id::text AS id, title, title_pt, year FROM movies`,
    )
    return rows
  })
} catch (err) {
  console.error('Falha ao conectar/ler o Render:', err.message)
  await pool.end().catch(() => {})
  process.exit(1)
}

const byId = new Map()
const byTitleYear = new Map()
const byTitlePtYear = new Map()
const byTitle = new Map()
for (const r of remoteRows) {
  byId.set(r.id, r.id)
  const t = norm(r.title)
  const pt = norm(r.title_pt)
  const y = r.year != null ? String(r.year) : ''
  if (t && y) byTitleYear.set(`${t}|${y}`, r.id)
  if (pt && y) byTitlePtYear.set(`${pt}|${y}`, r.id)
  if (t && !byTitle.has(t)) byTitle.set(t, r.id)
  if (pt && !byTitle.has(pt)) byTitle.set(pt, r.id)
}

const pairs = []
const missingRows = []
for (const m of list) {
  const id = resolveId(m, byId, byTitleYear, byTitlePtYear, byTitle)
  if (!id) {
    missingRows.push(`${m.titlePt || m.title} (${m.year ?? '?'})`)
    continue
  }
  pairs.push({
    id,
    traits: JSON.stringify(m.traits),
    whoamiPool: m.whoamiPool ?? null,
  })
}

console.log(
  `Match: ${pairs.length} ok, ${missingRows.length} sem filme no Render. Gravando em lotes de ${BATCH}…`,
)

let updated = 0

async function applyBatch(batch) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    for (const row of batch) {
      await client.query(
        `UPDATE movies
         SET cast_json = jsonb_set(
               COALESCE(NULLIF(cast_json, 'null'::jsonb), '{}'::jsonb),
               '{_traits}',
               $2::jsonb,
               true
             ),
             whoami_pool = CASE
               WHEN $3::boolean IS NULL THEN whoami_pool
               ELSE $3::boolean
             END
         WHERE id::text = $1`,
        [row.id, row.traits, row.whoamiPool],
      )
    }
    await client.query('COMMIT')
  } catch (err) {
    try {
      await client.query('ROLLBACK')
    } catch {
      /* ignore */
    }
    throw err
  } finally {
    client.release()
  }
}

for (let i = 0; i < pairs.length; i += BATCH) {
  const batch = pairs.slice(i, i + BATCH)
  const label = `batch ${i / BATCH + 1}/${Math.ceil(pairs.length / BATCH)}`

  await withRetry(label, async () => {
    try {
      await applyBatch(batch)
    } catch (err) {
      if (isConnError(err)) {
        await pool.end().catch(() => {})
        pool = makePool()
      }
      throw err
    }
  })

  updated += batch.length
  if (updated % 400 === 0 || updated === pairs.length) {
    console.log(`… ${updated}/${pairs.length}`)
  }
}

console.log(
  JSON.stringify(
    {
      sourceCount: list.length,
      remoteMovies: remoteRows.length,
      updated,
      missing: missingRows.length,
      missingSample: missingRows.slice(0, 20),
    },
    null,
    2,
  ),
)

await pool.end().catch(() => {})
process.exit(0)
