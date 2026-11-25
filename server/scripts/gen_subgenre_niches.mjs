/**
 * Gera server/src/whoamiSubgenreNiches.js a partir das listas curadas.
 *   node scripts/gen_subgenre_niches.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

import { SUBGENRES } from '../src/whoamiGenreCatalog.js'

/**
 * Dados: scripts/subgenre_niches_data.json (chaves = ids v4 de SUBGENRES).
 * Rótulo e família vêm do catálogo; subgêneros removidos ficam em
 * scripts/subgenre_niches_archive.json (só referência, não é gerado).
 * @type {Record<string, { parent?: string, label?: string, items: string[] }>}
 */
const RAW = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'subgenre_niches_data.json'), 'utf8'),
)
const SUB_BY_ID = new Map(SUBGENRES.map((s) => [s.id, s]))
for (const id of Object.keys(RAW)) {
  if (!SUB_BY_ID.has(id)) {
    throw new Error(`Subgênero desconhecido no data.json: ${id} (veja LEGACY_SUBGENRE_MAP)`)
  }
}

function keyFromLabel(text, i) {
  const base = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 36)
  return base || `q${i + 1}`
}

function questionText(label) {
  const t = String(label).trim()
  if (t.endsWith('?')) return t
  // frases nominais → pergunta SIM/NÃO natural
  return `A trama envolve: ${t.charAt(0).toLowerCase()}${t.slice(1)}?`
}

const usedKeys = new Map()
const niches = {}
for (const [subId, def] of Object.entries(RAW)) {
  const keys = new Set()
  // item: "Rótulo" (texto gerado pelo template) ou { label, text } (texto curado)
  const questions = def.items.map((item, i) => {
    const label = typeof item === 'string' ? item : item.label
    const text = typeof item === 'string' ? questionText(item) : item.text
    let key = keyFromLabel(label, i)
    if (keys.has(key)) key = `${key}_${i + 1}`
    keys.add(key)
    return { key, text, label }
  })
  const sub = SUB_BY_ID.get(subId)
  niches[subId] = {
    parent: sub.families[0],
    families: sub.families,
    label: sub.label,
    questions,
  }
  usedKeys.set(subId, questions.length)
}

const outPath = path.join(__dirname, '../src/whoamiSubgenreNiches.js')
const body = `/**
 * Nichos por subgênero — gerado por scripts/gen_subgenre_niches.mjs
 * NÃO editar à mão; rode o gerador após atualizar os dados.
 */

export const SUBGENRE_NICHES = ${JSON.stringify(niches, null, 2)}

export function subgenreNicheCategoryId(subId) {
  return \`niche_sg_\${subId}\`
}

export function subgenreNicheQuestionId(subId, key) {
  return \`sg_\${subId}_\${key}\`
}

export function buildSubgenreNicheCategories(sortStart = 300) {
  return Object.entries(SUBGENRE_NICHES).map(([subId, def], i) => ({
    id: subgenreNicheCategoryId(subId),
    label: \`Nicho · \${def.label}\`,
    sort_order: sortStart + i,
  }))
}

export function buildSubgenreNicheQuestions(unlockYes) {
  const out = []
  for (const [subId, def] of Object.entries(SUBGENRE_NICHES)) {
    const cat = subgenreNicheCategoryId(subId)
    const unlock = unlockYes(\`sub_\${subId}\`)
    def.questions.forEach((q, i) => {
      out.push({
        id: subgenreNicheQuestionId(subId, q.key),
        category_id: cat,
        text: q.text,
        sort_order: (i + 1) * 10,
        rule: { type: 'subDeep', subgenre: subId, key: q.key },
        unlock,
        tier: 'niche_subgenre',
      })
    })
  }
  return out
}

export function publicSubgenreNicheMeta() {
  return Object.entries(SUBGENRE_NICHES).map(([id, def]) => ({
    id,
    parent: def.parent,
    label: def.label,
    questions: def.questions.map((q) => ({ key: q.key, label: q.label, text: q.text })),
  }))
}
`

fs.writeFileSync(outPath, body)
const totalQ = Object.values(niches).reduce((n, d) => n + d.questions.length, 0)
console.log(`OK ${Object.keys(niches).length} subgêneros · ${totalQ} perguntas → ${outPath}`)
