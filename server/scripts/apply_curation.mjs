/**
 * Aplica um lote de pré-curadoria (scripts/curation/batchNN.json) no banco LOCAL.
 *
 *   node scripts/apply_curation.mjs scripts/curation/batch01.json          # só valida
 *   node scripts/apply_curation.mjs scripts/curation/batch01.json --apply  # grava
 *
 * Cada filme do lote:
 *   id | title+year         filme do pool (id pode ser só o prefixo do uuid)
 *   primaryGenre, secondaryGenres, subgenres
 *   top      campos de topo explícitos (format, studios, region, basedOnBook…)
 *   yes      SIM   (lista ou string separada por espaço: "p.male s.war d.oscar")
 *   unknown  NÃO SEI
 *   no       NÃO forçado (só necessário pra contrariar um fato automático)
 *   sub      nichos: { subId: { y: "chave chave", u: "chave" } } (resto = NÃO)
 *            ou o formato antigo { chave: true/false/null }
 *   doubts   dúvidas pra revisão
 * Prefixos: s=story p=protagonist a=antagonist d=production; sem prefixo = topo.
 * Todo campo não citado vira NÃO. Fatos de data/curation/facts.json (TMDB +
 * Wikidata) preenchem Oscar, estúdios, franquia, livro, HQ e formato quando o
 * lote não diz nada.
 *
 * Filme já curado à mão (≥50% e sem _traits.curation): modo PREENCHIMENTO, só
 * grava campos que estavam vazios; divergências viram dúvidas. Gêneros,
 * subgêneros e nichos são sempre gravados (modelo v4).
 *
 * Backup dos traits anteriores em data/curation/backup/ (fora do git).
 * Marca _traits.curation = { status: 'pre_curated', batch, mode, doubts }.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { query, pool } from '../src/db.js'
import {
  emptyAntagonist,
  emptyProduction,
  emptyProtagonist,
  emptyStory,
  mergeTraitsPatch,
  traitsCompleteness,
} from '../src/whoami.js'
import { familiesOfSubgenre } from '../src/whoamiGenreCatalog.js'
import { SUBGENRE_NICHES } from '../src/whoamiSubgenreNiches.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const file = process.argv[2]
const APPLY = process.argv.includes('--apply')
if (!file) {
  console.error('uso: node scripts/apply_curation.mjs <lote.json> [--apply]')
  process.exit(1)
}
const batchName = path.basename(file, '.json')
const batch = JSON.parse(fs.readFileSync(file, 'utf8'))
const FACTS_PATH = path.join(__dirname, '../data/curation/facts.json')
const FACTS = fs.existsSync(FACTS_PATH) ? JSON.parse(fs.readFileSync(FACTS_PATH, 'utf8')) : {}

const GROUPS = {
  s: ['story', emptyStory()],
  p: ['protagonist', emptyProtagonist()],
  a: ['antagonist', emptyAntagonist()],
  d: ['production', emptyProduction()],
}
const STRING_KEYS = new Set(['species', 'color'])
const TOP_BOOLS = ['basedOnBook', 'isAdaptation', 'franchise', 'basedOnTrueEvents', 'classic', 'independent']
const HUMAN_MIN_PCT = 50

const STUDIO_MATCHERS = [
  ['pixar', /\bpixar\b/i],
  ['ghibli', /ghibli/i],
  ['illumination', /\billumination\b/i],
  ['dreamworks', /dreamworks/i],
  ['a24', /\ba24\b/i],
  ['legendary', /\blegendary\b/i],
  ['warner', /warner\s*bros|new\s*line\s*cinema/i],
  ['universal', /universal\s*pictures/i],
  ['paramount', /\bparamount\b/i],
  ['fox', /20th\s*century|twentieth\s*century|searchlight/i],
  ['columbia', /columbia\s*pictures/i],
  ['sony', /sony\s*pictures|columbia\s*pictures/i],
  ['disney', /walt\s*disney|disney\s*enterprises|\bdisney\b/i],
]

const words = (v) => (Array.isArray(v) ? v : String(v || '').split(/\s+/)).filter(Boolean)

/** Fatos automáticos → valores padrão (o lote sempre ganha). */
function factDefaults(fact) {
  if (!fact) return { top: {}, prod: {} }
  const kw = (fact.keywords || []).map((k) => k.toLowerCase())
  const has = (re) => kw.some((k) => re.test(k))
  const top = {}
  top.format = (fact.genreIds || []).includes(16) ? 'animation' : 'live_action'
  const studios = new Set()
  for (const c of fact.companies || []) for (const [id, re] of STUDIO_MATCHERS) if (re.test(c)) studios.add(id)
  top.studios = [...studios]
  if (fact.collection) top.franchise = true
  if (has(/based on (a )?(novel|book)|based on young adult novel/)) top.basedOnBook = true
  const prod = {}
  if (fact.oscars) Object.assign(prod, fact.oscars)
  if (has(/based on comic|graphic novel|based on manga/)) prod.adaptedFromComics = true
  if (has(/based on (video ?game)/)) prod.adaptedFromGame = true
  if (has(/based on (a )?(play|musical)|stage musical/)) prod.basedOnPlay = true
  if (has(/^remake$/)) prod.isRemake = true
  if (top.basedOnBook || prod.adaptedFromComics || prod.adaptedFromGame || prod.basedOnPlay) top.isAdaptation = true
  return { top, prod }
}

function setRef(patch, ref, val, errors) {
  const [pre, key] = ref.split('.')
  if (!key) {
    if (!TOP_BOOLS.includes(pre)) errors.push(`campo desconhecido: ${ref}`)
    else patch[pre] = val
    return
  }
  const g = GROUPS[pre]
  if (!g || !(key in g[1]) || STRING_KEYS.has(key)) errors.push(`campo desconhecido: ${ref}`)
  else patch[g[0]][key] = val
}

function buildPatch(f, fact, errors) {
  const auto = factDefaults(fact)
  const patch = {
    primaryGenre: f.primaryGenre,
    secondaryGenres: f.secondaryGenres || [],
    subgenres: f.subgenres || [],
  }
  for (const [, [group, empty]] of Object.entries(GROUPS)) {
    patch[group] = {}
    for (const k of Object.keys(empty)) if (!STRING_KEYS.has(k)) patch[group][k] = false
  }
  for (const k of TOP_BOOLS) patch[k] = false
  patch.production.theatricalRelease = true
  Object.assign(patch, auto.top)
  Object.assign(patch.production, auto.prod)
  if (patch.format === 'animation') patch.production.animation3d = null
  Object.assign(patch, f.top || {})

  const yes = words(f.yes)
  const unk = words(f.unknown)
  const no = words(f.no)
  for (const r of yes) setRef(patch, r, true, errors)
  for (const r of unk) setRef(patch, r, null, errors)
  for (const r of no) setRef(patch, r, false, errors)
  const dup = yes.filter((x) => unk.includes(x) || no.includes(x))
  if (dup.length) errors.push(`campo em duas listas: ${dup.join(', ')}`)
  if (patch.format === 'animation' && patch.production.animation3d == null && !unk.includes('d.animation3d')) {
    const p = patch.production
    if (p.animation2d || p.stopMotion) p.animation3d = false
    else errors.push('animação: diga d.animation2d / d.animation3d / d.stopMotion')
  }

  const genres = new Set([patch.primaryGenre, ...patch.secondaryGenres])
  for (const sid of patch.subgenres) {
    const fams = familiesOfSubgenre(sid)
    if (!fams.length) errors.push(`subgênero desconhecido: ${sid}`)
    else if (!fams.some((x) => genres.has(x))) errors.push(`subgênero ${sid} inalcançável (famílias ${fams.join('/')})`)
  }
  patch.subDeep = {}
  for (const sid of patch.subgenres) {
    const def = SUBGENRE_NICHES[sid]
    if (!def) continue
    const keys = def.questions.map((q) => q.key)
    const raw = (f.sub || {})[sid]
    if (!raw) {
      errors.push(`subgênero ${sid} sem nichos respondidos`)
      continue
    }
    const bag = Object.fromEntries(keys.map((k) => [k, false]))
    if ('y' in raw || 'u' in raw) {
      for (const k of words(raw.y)) k in bag ? (bag[k] = true) : errors.push(`nicho ${sid}.${k} não existe`)
      for (const k of words(raw.u)) k in bag ? (bag[k] = null) : errors.push(`nicho ${sid}.${k} não existe`)
    } else {
      for (const [k, v] of Object.entries(raw)) k in bag ? (bag[k] = v) : errors.push(`nicho ${sid}.${k} não existe`)
    }
    patch.subDeep[sid] = bag
  }
  for (const sid of Object.keys(f.sub || {})) {
    if (!patch.subgenres.includes(sid)) errors.push(`nicho ${sid} sem o subgênero marcado`)
  }
  return patch
}

/** Modo preenchimento: mantém o que o curador humano já respondeu. */
function keepHuman(patch, prev, doubts) {
  const lab = { story: 's', protagonist: 'p', antagonist: 'a', production: 'd' }
  for (const k of [...TOP_BOOLS, 'format', 'region']) {
    if (prev[k] == null || !(k in patch)) continue
    if (patch[k] != null && patch[k] !== prev[k]) doubts.push(`Você marcou ${k} = ${prev[k]}; eu marcaria ${patch[k]}. Mantive o seu.`)
    patch[k] = prev[k]
  }
  if (Array.isArray(prev.studios) && prev.studios.length) patch.studios = prev.studios
  for (const group of Object.keys(lab)) {
    const old = prev[group] || {}
    for (const [k, v] of Object.entries(old)) {
      if (v == null || !(k in patch[group])) continue
      const mine = patch[group][k]
      if (mine != null && mine !== v) doubts.push(`Você marcou ${lab[group]}.${k} = ${v ? 'SIM' : 'NÃO'}; eu marcaria ${mine ? 'SIM' : 'NÃO'}. Mantive o seu.`)
      patch[group][k] = v
    }
  }
}

const backup = {}
let failed = false
let n = 0
for (const f of batch.films) {
  const { rows } = f.id
    ? await query(`SELECT id::text AS id, title, title_pt, year, cast_json FROM movies WHERE whoami_pool AND id::text LIKE $1`, [`${f.id}%`])
    : await query(`SELECT id::text AS id, title, title_pt, year, cast_json FROM movies WHERE whoami_pool AND lower(title) = lower($1) AND year = $2`, [f.title, f.year])
  const label = `${f.title || f.id}${f.year ? ` (${f.year})` : ''}`
  if (rows.length !== 1) {
    console.log(`✗ ${label}: ${rows.length} no pool`)
    failed = true
    continue
  }
  const m = rows[0]
  const prev = m.cast_json?._traits || {}
  const errors = []
  const patch = buildPatch(f, FACTS[m.id], errors)
  if (errors.length) {
    console.log(`✗ ${m.title_pt || m.title} (${m.year}):\n   - ${errors.join('\n   - ')}`)
    failed = true
    continue
  }
  const doubts = [...(f.doubts || [])]
  const before = traitsCompleteness(m).pct
  const human = prev.curation ? prev.curation.mode === 'fill' : before >= HUMAN_MIN_PCT
  if (human) keepHuman(patch, prev, doubts)
  const next = mergeTraitsPatch(m.cast_json, patch)
  next._traits.curation = {
    status: 'pre_curated',
    batch: batchName,
    mode: human ? 'fill' : 'full',
    at: new Date().toISOString(),
    doubts,
  }
  const after = traitsCompleteness({ cast_json: next }).pct
  n++
  console.log(`✓ ${m.title_pt || m.title} (${m.year}) · ${before}% → ${after}%${human ? ' · preenchimento' : ''} · ${next._traits.primaryGenre} + [${next._traits.secondaryGenres.join(', ')}] · ${next._traits.subgenres.join(', ') || '—'}${doubts.length ? ` · ${doubts.length} dúvidas` : ''}`)
  if (APPLY) {
    if (!prev.curation) backup[m.id] = { title: m.title, year: m.year, traits: m.cast_json?._traits ?? null }
    await query(`UPDATE movies SET cast_json = $2::jsonb WHERE id = $1::uuid`, [m.id, JSON.stringify(next)])
  }
}
if (APPLY && Object.keys(backup).length) {
  const dir = path.join(__dirname, '../data/curation/backup')
  fs.mkdirSync(dir, { recursive: true })
  const out = path.join(dir, `${batchName}_original.json`)
  const prevBackup = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {}
  fs.writeFileSync(out, JSON.stringify({ ...backup, ...prevBackup }, null, 2) + '\n')
  console.log(`backup dos originais → ${out}`)
}
console.log(`${n}/${batch.films.length} ok · ${APPLY ? 'gravado no banco local' : 'só validação (use --apply pra gravar)'}`)
await pool.end()
process.exit(failed ? 1 : 0)
