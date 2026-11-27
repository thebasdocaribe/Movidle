/**
 * Copia MP4s locais pra web/public/clips e seta clip_path no banco.
 * Uso: node scripts/ingest_local_clips.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { query, pool } from '../src/db.js'
import {
  buildCastJsonFromTmdb,
  directorNameFromCredits,
  posterUrlFromPath,
} from '../src/castFromTmdb.js'
import { fetchMovieBundle, tmdbConfigured } from '../src/tmdb.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

const ROOT = path.resolve(__dirname, '../..')
const CLIPS_DIR = path.join(ROOT, 'web', 'public', 'clips')
const SRC_DIR =
  process.argv[2] ||
  'C:\\Users\\mteodoro\\Downloads\\clipes\\drive-download-20261127T114607Z-1-001'

/** @type {{ file: string, slug: string, title: string, year: number, tmdbId?: number }[]} */
const CLIPS = [
  {
    file: 'a fantastica fabrica de chocolate.mp4',
    slug: 'charlie-and-the-chocolate-factory',
    title: 'Charlie and the Chocolate Factory',
    year: 2005,
  },
  {
    file: 'a noiva cadaver.mp4',
    slug: 'corpse-bride',
    title: 'Corpse Bride',
    year: 2005,
  },
  {
    file: 'jumanji.mp4',
    slug: 'jumanji',
    title: 'Jumanji',
    year: 1995,
  },
  {
    file: 'o mascara.mp4',
    slug: 'the-mask',
    title: 'The Mask',
    year: 1994,
  },
  {
    file: 'o pequenino.mp4',
    slug: 'little-man',
    title: 'Little Man',
    year: 2006,
    tmdbId: 9072,
  },
  {
    file: 'scooby doo.mp4',
    slug: 'scooby-doo',
    title: 'Scooby-Doo',
    year: 2002,
  },
]

async function ensureMovie(entry) {
  const { rows } = await query(
    `SELECT id::text AS id, title, title_pt, year, clip_path
     FROM movies
     WHERE lower(title) = lower($1)
       AND ($2::int IS NULL OR year = $2::int)
     LIMIT 1`,
    [entry.title, entry.year],
  )
  if (rows[0]) return rows[0]

  if (!entry.tmdbId) {
    throw new Error(`Filme não encontrado no DB: ${entry.title} (${entry.year})`)
  }
  if (!tmdbConfigured()) {
    throw new Error('TMDB_API_KEY ausente — não dá pra criar Little Man')
  }

  const bundle = await fetchMovieBundle(entry.tmdbId)
  if (!bundle) throw new Error(`TMDB ${entry.tmdbId} não encontrado`)
  const { details, credits } = bundle
  const castJson = buildCastJsonFromTmdb(details, credits, {
    id: details.id,
    popularity: details.popularity,
    vote_count: details.vote_count,
  })
  const year = details.release_date
    ? Number(String(details.release_date).slice(0, 4)) || entry.year
    : entry.year
  const title = details.original_title || details.title || entry.title
  const titlePt = details.title || title
  const posterUrl = posterUrlFromPath(details.poster_path)
  if (!posterUrl) throw new Error(`${title}: sem pôster TMDB`)
  const aliases = Array.from(new Set([title, titlePt, 'O Pequenino'].filter(Boolean)))
  const director = directorNameFromCredits(credits)

  const { rows: inserted } = await query(
    `INSERT INTO movies
       (title, title_pt, year, aliases, license, source_url, attribution,
        poster_path, clip_path, director, cast_json)
     VALUES
       ($1,$2,$3,$4,'review',$5,'TMDB',$6,NULL,$7,$8::jsonb)
     RETURNING id::text AS id, title, title_pt, year, clip_path`,
    [
      title,
      titlePt,
      year,
      aliases,
      `https://www.themoviedb.org/movie/${details.id}`,
      posterUrl,
      director,
      JSON.stringify(castJson),
    ],
  )
  console.log('  + criado no DB:', inserted[0].title, inserted[0].year)
  return inserted[0]
}

fs.mkdirSync(CLIPS_DIR, { recursive: true })

const results = []
for (const entry of CLIPS) {
  const src = path.join(SRC_DIR, entry.file)
  if (!fs.existsSync(src)) {
    console.error('Arquivo ausente:', src)
    results.push({ ...entry, ok: false, error: 'missing file' })
    continue
  }
  const destName = `${entry.slug}.mp4`
  const dest = path.join(CLIPS_DIR, destName)
  fs.copyFileSync(src, dest)
  const clipPath = `/clips/${destName}`
  const movie = await ensureMovie(entry)
  await query(`UPDATE movies SET clip_path = $2 WHERE id = $1::uuid`, [
    movie.id,
    clipPath,
  ])
  const sizeMb = (fs.statSync(dest).size / (1024 * 1024)).toFixed(1)
  console.log(`OK ${entry.slug} → ${movie.title} (${movie.year}) · ${sizeMb}MB`)
  results.push({
    slug: entry.slug,
    title: movie.title,
    year: movie.year,
    id: movie.id,
    clipPath,
    ok: true,
  })
}

console.log(JSON.stringify({ count: results.filter((r) => r.ok).length, results }, null, 2))
await pool.end()
process.exit(0)
