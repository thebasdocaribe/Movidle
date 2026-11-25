/**
 * Aplica um lote de pré-curadoria (scripts/curation/batchNN.json) no banco LOCAL.
 *
 *   node scripts/apply_curation.mjs scripts/curation/batch01.json          # só valida
 *   node scripts/apply_curation.mjs scripts/curation/batch01.json --apply  # grava
 *
 * Regra do lote: `yes` = SIM, `unknown` = não sei, todo outro campo de
 * story/protagonist/antagonist/production = NÃO. Campos objetivos já
 * preenchidos (região, duração, gêneros TMDB) só mudam se vierem em `top`.
 * Antes de gravar, salva os traits anteriores em data/curation/backup/ (fora do git).
 * Marca _traits.curation = { status: 'pre_curated', batch, doubts }.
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

const file = process.argv[2]
const APPLY = process.argv.includes('--apply')
if (!file) {
  console.error('uso: node scripts/apply_curation.mjs <lote.json> [--apply]')
  process.exit(1)
}
const batchName = path.basename(file, '.json')
const batch = JSON.parse(fs.readFileSync(file, 'utf8'))

const GROUPS = {
  s: ['story', emptyStory()],
  p: ['protagonist', emptyProtagonist()],
  a: ['antagonist', emptyAntagonist()],
  d: ['production', emptyProduction()],
}
const STRING_KEYS = new Set(['species', 'color'])
const TOP_BOOLS = ['basedOnBook', 'isAdaptation', 'franchise', 'basedOnTrueEvents', 'classic', 'independent']

function buildPatch(f, errors) {
  const patch = {
    primaryGenre: f.primaryGenre,
    secondaryGenres: f.secondaryGenres,
    subgenres: f.subgenres,
    ...f.top,
  }
  // todo campo bool dos grupos começa NÃO
  for (const [, [group, empty]] of Object.entries(GROUPS)) {
    patch[group] = {}
    for (const k of Object.keys(empty)) if (!STRING_KEYS.has(k)) patch[group][k] = false
  }
  for (const k of TOP_BOOLS) if (!(k in patch)) patch[k] = false
  const mark = (list, val) => {
    for (const ref of list || []) {
      const [pre, key] = ref.split('.')
      if (!key) {
        if (!TOP_BOOLS.includes(pre)) errors.push(`campo desconhecido: ${ref}`)
        else patch[pre] = val
        continue
      }
      const g = GROUPS[pre]
      if (!g || !(key in g[1]) || STRING_KEYS.has(key)) errors.push(`campo desconhecido: ${ref}`)
      else patch[g[0]][key] = val
    }
  }
  mark(f.yes, true)
  mark(f.unknown, null)
  const dup = (f.yes || []).filter((x) => (f.unknown || []).includes(x))
  if (dup.length) errors.push(`em yes e unknown ao mesmo tempo: ${dup.join(', ')}`)

  // subgêneros: precisam ser alcançáveis pelos gêneros do filme
  const genres = new Set([f.primaryGenre, ...(f.secondaryGenres || [])])
  for (const sid of f.subgenres || []) {
    const fams = familiesOfSubgenre(sid)
    if (!fams.length) errors.push(`subgênero desconhecido: ${sid}`)
    else if (!fams.some((x) => genres.has(x)))
      errors.push(`subgênero ${sid} inalcançável (famílias ${fams.join('/')})`)
  }
  // nichos: chaves completas e válidas
  patch.subDeep = {}
  for (const [sid, bag] of Object.entries(f.sub || {})) {
    const def = SUBGENRE_NICHES[sid]
    if (!def) {
      errors.push(`nicho de subgênero desconhecido: ${sid}`)
      continue
    }
    if (!(f.subgenres || []).includes(sid)) errors.push(`nicho ${sid} sem o subgênero marcado`)
    const keys = def.questions.map((q) => q.key)
    for (const k of Object.keys(bag)) if (!keys.includes(k)) errors.push(`nicho ${sid}.${k} não existe`)
    const missing = keys.filter((k) => !(k in bag))
    if (missing.length) errors.push(`nicho ${sid} sem resposta: ${missing.join(', ')}`)
    patch.subDeep[sid] = bag
  }
  for (const sid of f.subgenres || []) {
    if (SUBGENRE_NICHES[sid] && !(f.sub || {})[sid]) errors.push(`subgênero ${sid} sem nichos respondidos`)
  }
  return patch
}

const backup = {}
let failed = false
for (const f of batch.films) {
  const { rows } = await query(
    `SELECT id::text AS id, title, year, cast_json FROM movies
     WHERE whoami_pool = true AND lower(title) = lower($1) AND year = $2`,
    [f.title, f.year],
  )
  if (rows.length !== 1) {
    console.log(`✗ ${f.title} (${f.year}): ${rows.length} no pool`)
    failed = true
    continue
  }
  const m = rows[0]
  const errors = []
  const patch = buildPatch(f, errors)
  if (errors.length) {
    console.log(`✗ ${f.title}:\n   - ${errors.join('\n   - ')}`)
    failed = true
    continue
  }
  const next = mergeTraitsPatch(m.cast_json, patch)
  next._traits.curation = {
    status: 'pre_curated',
    batch: batchName,
    at: new Date().toISOString(),
    doubts: f.doubts || [],
  }
  const before = traitsCompleteness(m).pct
  const after = traitsCompleteness({ cast_json: next }).pct
  const sg = next._traits.subgenres.join(', ') || '—'
  console.log(`✓ ${f.title} (${f.year}) · ${before}% → ${after}% · ${next._traits.primaryGenre} + [${next._traits.secondaryGenres.join(', ')}] · ${sg}`)
  if (APPLY) {
    backup[m.id] = { title: m.title, year: m.year, traits: m.cast_json?._traits ?? null }
    await query(`UPDATE movies SET cast_json = $2::jsonb WHERE id = $1::uuid`, [m.id, JSON.stringify(next)])
  }
}
if (APPLY && Object.keys(backup).length) {
  const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data/curation/backup')
  fs.mkdirSync(dir, { recursive: true })
  const out = path.join(dir, `${batchName}_${Date.now()}.json`)
  fs.writeFileSync(out, JSON.stringify(backup, null, 2) + '\n')
  console.log(`backup → ${out}`)
}
console.log(APPLY ? 'gravado no banco local' : 'só validação (use --apply pra gravar)')
await pool.end()
process.exit(failed ? 1 : 0)
