/**
 * Exporta cast_json._traits (+ whoami_pool) do banco LOCAL.
 * Uso (pasta server/):
 *   node scripts/export_whoami_traits.mjs
 * Gera: server/data/whoami_traits_export.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { query, pool } from '../src/db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outPath = path.join(__dirname, '../data/whoami_traits_export.json')

const { rows } = await query(
  `SELECT id::text AS id,
          title,
          title_pt,
          year,
          whoami_pool,
          cast_json -> '_traits' AS traits
   FROM movies
   WHERE cast_json ? '_traits'
     AND cast_json -> '_traits' IS NOT NULL
     AND cast_json -> '_traits' <> '{}'::jsonb
   ORDER BY lower(COALESCE(title_pt, title))`,
)

const payload = {
  exportedAt: new Date().toISOString(),
  count: rows.length,
  movies: rows.map((r) => ({
    id: r.id,
    title: r.title,
    titlePt: r.title_pt,
    year: r.year,
    whoamiPool: Boolean(r.whoami_pool),
    traits: r.traits,
  })),
}

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + '\n', 'utf8')

console.log(`OK ${payload.count} filmes com traits → ${outPath}`)
await pool.end()
