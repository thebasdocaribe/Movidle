/**
 * Coleta fatos objetivos (TMDB + Wikidata) de filmes do pool Quem Sou Eu
 * pra apoiar a pré-curadoria. Não grava nada no banco.
 *
 *   node scripts/curation_facts.mjs "Toy Story:1995" "Matrix:1999" ...
 *   node scripts/curation_facts.mjs --pool   # todo o pool que ainda não está em facts.json
 *   → server/data/curation/facts.json (acumula; chave = id do filme)
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { query, pool } from '../src/db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env'), quiet: true })

const TMDB = 'https://api.themoviedb.org/3'
const OUT_DIR = path.join(__dirname, '../data/curation')
const OUT = path.join(OUT_DIR, 'facts.json')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function tmdb(pathname, params = {}) {
  const url = new URL(`${TMDB}${pathname}`)
  url.searchParams.set('api_key', process.env.TMDB_API_KEY)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url)
    if (res.status === 429) {
      await sleep(1200 * (i + 1))
      continue
    }
    if (!res.ok) throw new Error(`TMDB ${res.status} ${pathname}`)
    return res.json()
  }
  throw new Error('TMDB rate limit')
}

function tmdbIdOf(m) {
  const id = m?.cast_json?._tmdb?.id
  if (id) return Number(id)
  const hit = /themoviedb\.org\/movie\/(\d+)/i.exec(m?.source_url || '')
  if (hit) return Number(hit[1])
  const hit2 = /TMDB\s*#(\d+)/i.exec(m?.attribution || '')
  return hit2 ? Number(hit2[1]) : null
}

/** Oscar: qualquer categoria + Melhor Filme (Q102427), via Wikidata. */
async function oscarsFromWikidata(imdbId) {
  if (!imdbId) return null
  const q = `
SELECT ?nominated ?awarded ?bpNom ?bpWin WHERE {
  ?film wdt:P345 "${imdbId}" .
  BIND(EXISTS { ?film wdt:P1411 ?n . ?n wdt:P31?/wdt:P279* wd:Q19020 } AS ?nominated)
  BIND(EXISTS { ?film wdt:P166 ?a . ?a wdt:P31?/wdt:P279* wd:Q19020 } AS ?awarded)
  BIND(EXISTS { ?film wdt:P1411 wd:Q102427 } AS ?bpNom)
  BIND(EXISTS { ?film wdt:P166 wd:Q102427 } AS ?bpWin)
}`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', q)
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'CineBlitzWhoami/1.0' },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return null
    const row = (await res.json())?.results?.bindings?.[0]
    if (!row) return null
    const b = (k) => String(row[k]?.value || '') === 'true'
    const bpWin = b('bpWin')
    const awarded = b('awarded') || bpWin
    return {
      oscar: awarded,
      oscarNominated: awarded || b('nominated') || b('bpNom'),
      oscarBestPicture: bpWin,
      oscarBestPictureNom: bpWin || b('bpNom'),
    }
  } catch {
    return null
  }
}

const POOL = process.argv.includes('--pool')
const specs = process.argv.slice(2).filter((a) => !a.startsWith('--')).map((s) => {
  const [title, year] = s.split(':')
  return { title, year: year ? Number(year) : null }
})
if (!specs.length && !POOL) {
  console.error('uso: node scripts/curation_facts.mjs "Título:ano" ... | --pool')
  process.exit(1)
}

fs.mkdirSync(OUT_DIR, { recursive: true })
const facts = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}
if (POOL) {
  const { rows } = await query(`SELECT title, year FROM movies WHERE whoami_pool = true ORDER BY year`)
  for (const r of rows) specs.push({ title: r.title, year: r.year })
}
const known = new Set(Object.values(facts).map((f) => `${f.title}|${f.year}`))
for (const s of specs) {
  if (POOL && known.has(`${s.title}|${s.year}`)) continue
  const { rows } = await query(
    `SELECT id::text AS id, title, title_pt, year, source_url, attribution, cast_json
     FROM movies
     WHERE whoami_pool = true
       AND (lower(title) = lower($1) OR lower(title_pt) = lower($1))
       AND ($2::int IS NULL OR year = $2)
     LIMIT 2`,
    [s.title, s.year],
  )
  if (rows.length !== 1) {
    console.log(`✗ ${s.title} (${s.year ?? '?'}): ${rows.length} resultados no pool`)
    continue
  }
  const m = rows[0]
  const tid = tmdbIdOf(m)
  if (!tid) {
    console.log(`✗ ${m.title}: sem id do TMDB`)
    continue
  }
  const d = await tmdb(`/movie/${tid}`, { language: 'en-US', append_to_response: 'keywords,external_ids,credits' })
  const ptd = await tmdb(`/movie/${tid}`, { language: 'pt-BR' })
  const oscars = await oscarsFromWikidata(d.external_ids?.imdb_id)
  facts[m.id] = {
    id: m.id,
    title: m.title,
    titlePt: m.title_pt,
    year: m.year,
    tmdbId: tid,
    imdbId: d.external_ids?.imdb_id || null,
    runtime: d.runtime,
    genres: (d.genres || []).map((g) => g.name),
    genreIds: (d.genres || []).map((g) => g.id),
    countries: (d.production_countries || []).map((c) => c.iso_3166_1),
    originalLanguage: d.original_language,
    companies: (d.production_companies || []).map((c) => c.name),
    collection: d.belongs_to_collection?.name || null,
    keywords: (d.keywords?.keywords || []).map((k) => k.name),
    director: (d.credits?.crew || []).filter((c) => c.job === 'Director').map((c) => c.name),
    topCast: (d.credits?.cast || []).slice(0, 6).map((c) => `${c.name} (${c.character})`),
    overview: d.overview,
    overviewPt: ptd.overview,
    oscars,
    currentTraits: m.cast_json?._traits || null,
  }
  console.log(`✓ ${m.title} (${m.year}) · TMDB ${tid} · Oscar ${JSON.stringify(oscars)}`)
  if (Object.keys(facts).length % 20 === 0) fs.writeFileSync(OUT, JSON.stringify(facts, null, 2) + '\n')
  await sleep(250)
}
fs.writeFileSync(OUT, JSON.stringify(facts, null, 2) + '\n')
await pool.end()
