/**
 * Lista keywords do TMDB que ainda não têm tradução em data/keywords_pt.json.
 * Sem tradução a palavra não aparece no modo Palavra-chave — rode depois de
 * cadastrar filmes novos e complete o dicionário (valor null = descartar).
 *
 *   node scripts/keywords_missing_pt.mjs            # resumo + lista
 *   node scripts/keywords_missing_pt.mjs --json     # {"termo": null, ...} pra colar
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import pg from 'pg'
import { KEYWORDS_MIN_CURATED, curateKeywords } from '../src/keywords.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

function makePool() {
  if (process.env.DATABASE_URL) {
    return new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.PGSSL === 'false' ? false : { rejectUnauthorized: false },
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

const pool = makePool()
const { rows } = await pool.query(
  `SELECT title, title_pt, cast_json->'_keywords'->'raw' AS raw
   FROM movies
   WHERE cast_json ? '_keywords' AND year IS NOT NULL AND poster_path IS NOT NULL`,
)
await pool.end()

// Só filmes com keywords brutas suficientes podem entrar no sorteio.
// curateKeywords aplica os mesmos filtros da lousa e avisa o que falta traduzir.
const missing = new Map()
for (const r of rows) {
  if (!Array.isArray(r.raw) || r.raw.length < KEYWORDS_MIN_CURATED) continue
  curateKeywords(r.raw, r, {
    onMissing: (name) => missing.set(name, (missing.get(name) || 0) + 1),
  })
}

const untranslated = [...missing.entries()].sort(
  (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
)

if (process.argv.includes('--json')) {
  console.log(
    JSON.stringify(Object.fromEntries(untranslated.map(([n]) => [n, null])), null, 0),
  )
} else {
  console.log(`${untranslated.length} keywords sem tradução`)
  for (const [name, count] of untranslated) console.log(`${count}	${name}`)
}
