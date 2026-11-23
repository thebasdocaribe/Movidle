/**
 * Pré-preenche traits OBJETIVAS do pool Quem sou eu (TMDB + Wikidata Oscar).
 * NÃO mexe em enredo/personagens/subgênero curado manualmente.
 *
 *   node scripts/backfill_whoami_objective.mjs
 *   node scripts/backfill_whoami_objective.mjs --limit 20
 *   node scripts/backfill_whoami_objective.mjs --force   # sobrescreve campos objetivos
 *   node scripts/backfill_whoami_objective.mjs --dry-run
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import pg from 'pg'
import { STUDIO_OPTIONS } from '../src/whoamiGenreCatalog.js'
import { whoamiPoolSql } from '../src/whoamiPoolCatalog.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

const TMDB = 'https://api.themoviedb.org/3'
const argv = process.argv.slice(2)
const DRY = argv.includes('--dry-run')
const FORCE = argv.includes('--force')
const limitIdx = argv.indexOf('--limit')
const LIMIT = limitIdx >= 0 ? Number(argv[limitIdx + 1]) : null

function apiKey() {
  const k = process.env.TMDB_API_KEY?.trim()
  if (!k) throw new Error('TMDB_API_KEY ausente no server/.env')
  return k
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

function makePool() {
  if (process.env.DATABASE_URL) {
    return new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.PGSSL === 'false'
          ? false
          : { rejectUnauthorized: false },
    })
  }
  return new pg.Pool({
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'cineblitz',
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD == null ? '' : String(process.env.PGPASSWORD),
  })
}

async function tmdb(pathname, params = {}) {
  const url = new URL(`${TMDB}${pathname}`)
  url.searchParams.set('api_key', apiKey())
  for (const [k, v] of Object.entries(params)) {
    if (v != null) url.searchParams.set(k, String(v))
  }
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
  const url = m?.source_url || ''
  const hit = /themoviedb\.org\/movie\/(\d+)/i.exec(url)
  if (hit) return Number(hit[1])
  const att = m?.attribution || ''
  const hit2 = /TMDB\s*#(\d+)/i.exec(att)
  if (hit2) return Number(hit2[1])
  return null
}

const REGION_PT = {
  US: 'EUA',
  GB: 'Reino Unido',
  UK: 'Reino Unido',
  JP: 'Japão',
  BR: 'Brasil',
  FR: 'França',
  DE: 'Alemanha',
  IT: 'Itália',
  ES: 'Espanha',
  KR: 'Coreia do Sul',
  CN: 'China',
  HK: 'Hong Kong',
  TW: 'Taiwan',
  IN: 'Índia',
  CA: 'Canadá',
  AU: 'Austrália',
  MX: 'México',
  AR: 'Argentina',
  SE: 'Suécia',
  DK: 'Dinamarca',
  NO: 'Noruega',
  FI: 'Finlândia',
  NL: 'Países Baixos',
  BE: 'Bélgica',
  IE: 'Irlanda',
  NZ: 'Nova Zelândia',
  RU: 'Rússia',
  PL: 'Polônia',
  CZ: 'Tchequia',
  AT: 'Áustria',
  CH: 'Suíça',
  PT: 'Portugal',
  ZA: 'África do Sul',
  TH: 'Tailândia',
  ID: 'Indonésia',
  TR: 'Turquia',
  EG: 'Egito',
  IR: 'Irã',
  IL: 'Israel',
  PH: 'Filipinas',
  SG: 'Singapura',
  MY: 'Malásia',
  CO: 'Colômbia',
  CL: 'Chile',
  PE: 'Peru',
  HU: 'Hungria',
  RO: 'Romênia',
  GR: 'Grécia',
}

const STUDIO_MATCHERS = [
  { id: 'pixar', re: /\bpixar\b/i },
  { id: 'ghibli', re: /ghibli|スタジオジブリ/i },
  { id: 'illumination', re: /\billumination\b/i },
  { id: 'dreamworks', re: /dreamworks/i },
  { id: 'a24', re: /\ba24\b/i },
  { id: 'legendary', re: /\blegendary\b/i },
  { id: 'warner', re: /warner\s*bros|new\s*line\s*cinema/i },
  { id: 'universal', re: /universal\s*pictures|universal\s*city/i },
  { id: 'paramount', re: /\bparamount\b/i },
  { id: 'fox', re: /20th\s*century|twentieth\s*century|fox\s*searchlight|searchlight\s*pictures/i },
  { id: 'columbia', re: /columbia\s*pictures/i },
  { id: 'sony', re: /sony\s*pictures|columbia\s*pictures/i },
  { id: 'disney', re: /walt\s*disney|disney\s*enterprises|\bdisney\b/i },
]

const MAJOR_STUDIO_IDS = new Set([
  'warner',
  'universal',
  'paramount',
  'fox',
  'sony',
  'columbia',
  'disney',
  'legendary',
])

function keywordNames(list) {
  return (list || [])
    .map((k) => String(k.name || '').toLowerCase())
    .filter(Boolean)
}

function hasKeyword(names, patterns) {
  return names.some((n) => patterns.some((re) => re.test(n)))
}

function detectStudios(companies) {
  const found = new Set()
  for (const c of companies || []) {
    const name = String(c.name || '')
    for (const m of STUDIO_MATCHERS) {
      if (m.re.test(name)) found.add(m.id)
    }
  }
  // Sony cobre Columbia; se só Columbia, mantém os dois ids úteis
  return [...found]
}

function detectFormat(genreIds, names) {
  const anim = genreIds.includes(16)
  const hybridKw = hasKeyword(names, [
    /live.?action.?animation/,
    /animation.?live.?action/,
    /mixed live.?action/,
  ])
  if (hybridKw) return 'hybrid'
  if (anim) return 'animation'
  return 'live_action'
}

function fillIfEmpty(obj, key, value) {
  if (value == null || value === '') return false
  if (!FORCE && obj[key] != null && obj[key] !== '') return false
  obj[key] = value
  return true
}

function fillBoolIfEmpty(obj, key, value) {
  if (value == null) return false
  if (!FORCE && obj[key] != null) return false
  obj[key] = value
  return true
}

async function oscarFromWikidata(imdbId) {
  if (!imdbId) return null
  const query = `
SELECT ?nominated ?awarded WHERE {
  ?film wdt:P345 "${imdbId}" .
  BIND(EXISTS { ?film wdt:P1411 ?n . ?n wdt:P31?/wdt:P279* wd:Q19020 } AS ?nominated)
  BIND(EXISTS { ?film wdt:P166 ?a . ?a wdt:P31?/wdt:P279* wd:Q19020 } AS ?awarded)
}`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('format', 'json')
  url.searchParams.set('query', query)
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'CineBlitzWhoami/1.0' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return null
    const data = await res.json()
    const row = data?.results?.bindings?.[0]
    if (!row) return { oscar: false, oscarNominated: false }
    const awarded = String(row.awarded?.value || '') === 'true'
    const nominated = String(row.nominated?.value || '') === 'true'
    return {
      oscar: awarded,
      oscarNominated: awarded || nominated,
    }
  } catch {
    return null
  }
}

function buildObjectivePatch(details, keywords, prevTraits) {
  const genreIds = (details.genres || []).map((g) => g.id).filter(Boolean)
  const names = keywordNames(keywords)
  const companies = details.production_companies || []
  const studiosHit = detectStudios(companies)
  const iso = details.production_countries?.[0]?.iso_3166_1 || null
  const region = iso ? REGION_PT[iso] || iso : null
  const format = detectFormat(genreIds, names)

  const basedOnBook = hasKeyword(names, [
    /based on (a )?novel/,
    /based on (a )?book/,
    /based on (the )?novel/,
    /\bnovel\b/,
    /young.?adult.?novel/,
  ])
    ? true
    : hasKeyword(names, [/original screenplay/])
      ? false
      : null

  const adaptedFromComics = hasKeyword(names, [
    /based on comic/,
    /comic book/,
    /manga/,
    /graphic novel/,
  ])
    ? true
    : null
  const adaptedFromGame = hasKeyword(names, [
    /based on video ?game/,
    /video game/,
  ])
    ? true
    : null
  const basedOnPlay = hasKeyword(names, [
    /based on (a )?play/,
    /based on (a )?musical/,
    /stage musical/,
  ])
    ? true
    : null
  const basedOnTrueEvents = hasKeyword(names, [
    /based on (a )?true story/,
    /true story/,
    /based on real/,
  ])
    ? true
    : null
  const isRemake = hasKeyword(names, [/\bremake\b/]) ? true : null
  const franchise = details.belongs_to_collection ? true : null
  const sequel = hasKeyword(names, [/\bsequel\b/])
    ? true
    : details.belongs_to_collection
      ? null
      : null

  let independent = null
  if (studiosHit.some((id) => MAJOR_STUDIO_IDS.has(id) || id === 'disney')) {
    independent = false
  } else if (
    studiosHit.includes('a24') ||
    hasKeyword(names, [/independent film/, /indie film/])
  ) {
    independent = true
  }

  const isAdaptation =
    basedOnBook === true ||
    adaptedFromComics === true ||
    adaptedFromGame === true ||
    basedOnPlay === true
      ? true
      : null

  const anime =
    format === 'animation' &&
    (iso === 'JP' ||
      hasKeyword(names, [/\banime\b/, /japan(ese)? animation/]))
      ? true
      : format === 'animation' && iso && iso !== 'JP'
        ? false
        : null

  const next = {
    ...(prevTraits && typeof prevTraits === 'object' ? { ...prevTraits } : {}),
  }
  const production = {
    ...(next.production && typeof next.production === 'object'
      ? next.production
      : {}),
  }

  const changed = []
  if (genreIds.length && (FORCE || !Array.isArray(next.genres) || !next.genres.length)) {
    next.genres = genreIds
    changed.push('genres')
  }
  if (fillIfEmpty(next, 'region', region)) changed.push('region')
  if (fillIfEmpty(next, 'runtime', details.runtime || null)) changed.push('runtime')
  if (fillIfEmpty(next, 'format', format)) changed.push('format')

  if (studiosHit.length) {
    const prev = Array.isArray(next.studios) ? next.studios.map(String) : []
    const merged = [...new Set(FORCE ? studiosHit : [...prev, ...studiosHit])]
    if (merged.sort().join() !== [...prev].sort().join()) {
      next.studios = merged
      changed.push('studios')
    }
  }

  if (fillBoolIfEmpty(next, 'basedOnBook', basedOnBook)) changed.push('basedOnBook')
  if (fillBoolIfEmpty(next, 'isAdaptation', isAdaptation)) changed.push('isAdaptation')
  if (fillBoolIfEmpty(next, 'franchise', franchise)) changed.push('franchise')
  if (fillBoolIfEmpty(next, 'basedOnTrueEvents', basedOnTrueEvents)) {
    changed.push('basedOnTrueEvents')
  }
  if (fillBoolIfEmpty(next, 'independent', independent)) changed.push('independent')

  if (fillBoolIfEmpty(production, 'adaptedFromComics', adaptedFromComics)) {
    changed.push('production.adaptedFromComics')
  }
  if (fillBoolIfEmpty(production, 'adaptedFromGame', adaptedFromGame)) {
    changed.push('production.adaptedFromGame')
  }
  if (fillBoolIfEmpty(production, 'basedOnPlay', basedOnPlay)) {
    changed.push('production.basedOnPlay')
  }
  if (fillBoolIfEmpty(production, 'isRemake', isRemake)) changed.push('production.isRemake')
  if (fillBoolIfEmpty(production, 'sequel', sequel)) changed.push('production.sequel')
  if (fillBoolIfEmpty(production, 'anime', anime)) changed.push('production.anime')

  next.production = production
  return { traits: next, changed, studiosHit }
}

const pool = makePool()
const { rows } = await pool.query(
  `SELECT id::text AS id, title, title_pt, year, source_url, attribution, cast_json
   FROM movies
   WHERE whoami_pool = true
   ORDER BY lower(COALESCE(title_pt, title))`,
)

const queue = (LIMIT != null ? rows.slice(0, LIMIT) : rows).filter((m) => tmdbIdOf(m))
console.log(
  `Whoami objective backfill · ${queue.length}/${rows.length} com TMDB` +
    (DRY ? ' · DRY-RUN' : '') +
    (FORCE ? ' · FORCE' : ''),
)

let updated = 0
let skipped = 0
let errors = 0
let oscarHits = 0

for (let i = 0; i < queue.length; i++) {
  const m = queue[i]
  const tmdbId = tmdbIdOf(m)
  const label = m.title_pt || m.title
  process.stdout.write(`[${i + 1}/${queue.length}] ${label} … `)
  try {
    const details = await tmdb(`/movie/${tmdbId}`, {
      language: 'pt-BR',
      append_to_response: 'external_ids',
    })
    await sleep(120)
    const kwData = await tmdb(`/movie/${tmdbId}/keywords`)
    await sleep(80)
    const keywords = kwData.keywords || []

    const prevTraits =
      m.cast_json?._traits && typeof m.cast_json._traits === 'object'
        ? m.cast_json._traits
        : {}
    const { traits, changed } = buildObjectivePatch(details, keywords, prevTraits)

    // Oscar via Wikidata (IMDb)
    const imdbId =
      details.external_ids?.imdb_id ||
      m.cast_json?._tmdb?.imdb_id ||
      null
    if (imdbId && (FORCE || traits.production?.oscar == null)) {
      const awards = await oscarFromWikidata(imdbId)
      await sleep(150)
      if (awards) {
        const production = { ...(traits.production || {}) }
        let oscarChanged = false
        if (fillBoolIfEmpty(production, 'oscar', awards.oscar)) oscarChanged = true
        if (fillBoolIfEmpty(production, 'oscarNominated', awards.oscarNominated)) {
          oscarChanged = true
        }
        traits.production = production
        if (oscarChanged) {
          changed.push('production.oscar*')
          if (awards.oscar || awards.oscarNominated) oscarHits += 1
        }
      }
    }

    if (!changed.length) {
      skipped += 1
      console.log('skip')
      continue
    }

    const castJson = {
      ...(typeof m.cast_json === 'object' && m.cast_json ? m.cast_json : {}),
      _traits: traits,
      _tmdb: {
        ...(m.cast_json?._tmdb || {}),
        id: tmdbId,
        ...(details.external_ids?.imdb_id
          ? { imdb_id: details.external_ids.imdb_id }
          : {}),
      },
    }

    if (!DRY) {
      await pool.query(`UPDATE movies SET cast_json = $2::jsonb WHERE id = $1::uuid`, [
        m.id,
        JSON.stringify(castJson),
      ])
    }
    updated += 1
    console.log(changed.join(','))
  } catch (err) {
    errors += 1
    console.log('ERRO', err.message)
  }
}

console.log(
  JSON.stringify(
    {
      pool: rows.length,
      queued: queue.length,
      updated,
      skipped,
      errors,
      oscarHits,
      dryRun: DRY,
      studioOptions: STUDIO_OPTIONS.map((s) => s.id),
    },
    null,
    2,
  ),
)

await pool.end()
process.exit(0)
