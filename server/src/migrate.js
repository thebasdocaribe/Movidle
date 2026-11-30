import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { seedCharacterCatalog } from './characterCatalog.js'
import { seedMoviesCatalog } from './moviesCatalog.js'
import { pool } from './db.js'
import { seedWhoamiCatalog } from './whoami.js'
import { seedWhoamiPool } from './whoamiPoolSeed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_DIR = path.join(__dirname, '../../db')

const MIGRATION_FILES = [
  'schema.sql',
  'auth.sql',
  'duel.sql',
  'daily_stats.sql',
  'cast_mode.sql',
  'cast_endless.sql',
  'character_mode.sql',
  // cria daily_pool_used — precisa vir antes de whoami/keywords, que alteram a constraint dela
  'daily_rotation.sql',
  'whoami_mode.sql',
  'keywords_mode.sql',
  'profile.sql',
  'admin.sql',
  'character_crops.sql',
  'achievements_stats.sql',
  'whoami_questions.sql',
  'whoami_unlock.sql',
  'whoami_pool.sql',
]

/** Clips em web/public/clips (vão pro dist no build). */
const CLIP_BY_TITLE = [
  ['Night of the Living Dead', '/clips/night-of-the-living-dead.mp4', 1968],
  ['Carnival of Souls', '/clips/carnival-of-souls.mp4'],
  ['Charade', '/clips/charade.mp4'],
  ['Detour', '/clips/detour.mp4'],
  ['D.O.A.', '/clips/doa.mp4'],
  ["The Brain That Wouldn't Die", '/clips/the-brain-that-wouldnt-die.mp4'],
  ['The Last Man on Earth', '/clips/the-last-man-on-earth.mp4'],
  ['Angel and the Badman', '/clips/angel-and-the-badman.mp4'],
  ['Beat the Devil', '/clips/beat-the-devil.mp4'],
  ['Nothing Sacred', '/clips/nothing-sacred.mp4'],
  ['Winnie-the-Pooh: Blood and Honey 2', '/clips/winnie-the-pooh-blood-and-honey-2.mp4'],
  ['Buddy', '/clips/buddy.mp4'],
  ['キュア', '/clips/cure.mp4'],
  ['The Ritual', '/clips/the-ritual.mp4'],
  ['Water Park Shark', '/clips/water-park-shark.mp4'],
  ['Fall', '/clips/fall.mp4', 2022],
  ['The Thing', '/clips/the-thing.mp4', 1982],
  ['Influencer', '/clips/influencer.mp4', 2023],
  ['Get Out', '/clips/get-out.mp4', 2017],
  ['Marty Supreme', '/clips/marty-supreme.mp4', 2025],
  ['The Drama', '/clips/the-drama.mp4', 2026],
  ['The Final Girls', '/clips/the-final-girls.mp4', 2015],
  ['Stay Alive', '/clips/stay-alive.mp4', 2006],
  ['Scary Movie', '/clips/scary-movie-6.mp4', 2026],
  ['Ice Cream Man', '/clips/ice-cream-man.mp4', 2026],
  ['Charlie and the Chocolate Factory', '/clips/charlie-and-the-chocolate-factory.mp4', 2005],
  ['Corpse Bride', '/clips/corpse-bride.mp4', 2005],
  ['Jumanji', '/clips/jumanji.mp4', 1995],
  ['The Mask', '/clips/the-mask.mp4', 1994],
  ['Little Man', '/clips/little-man.mp4', 2006],
  ['Scooby-Doo', '/clips/scooby-doo.mp4', 2002],
  ['Saw', '/clips/jogos-mortais.mp4', 2004],
  ['Freddy vs. Jason', '/clips/freddy-vs-jason.mp4', 2003],
  ['Valiant', '/clips/valiant.mp4', 2005],
  ['Jimmy Neutron: Boy Genius', '/clips/jimmy-neutron-boy-genius.mp4', 2001],
  ['Spider-Man: Brand New Day', '/clips/spider-man-brand-new-day.mp4', 2026],
  ['The Golden Compass', '/clips/the-golden-compass.mp4', 2007],
  // Domínio público em 1º/01/2027 (filmes de 1931)
  ['Dracula', '/clips/dracula-1931.mp4', 1931],
  ['Frankenstein', '/clips/frankenstein-1931.mp4', 1931],
  ['City Lights', '/clips/city-lights.mp4', 1931],
  ['M - Eine Stadt sucht einen Mörder', '/clips/m-1931.mp4', 1931],
  ['Dr. Jekyll and Mr. Hyde', '/clips/dr-jekyll-and-mr-hyde-1931.mp4', 1931],
  // Domínio público (Internet Archive) — scripts/clips/manifest.json
  ['A Trip to the Moon', '/clips/a-trip-to-the-moon.mp4', 1902],
  ['The Great Train Robbery', '/clips/the-great-train-robbery.mp4', 1903],
  ['The Cabinet of Dr. Caligari', '/clips/the-cabinet-of-dr-caligari.mp4', 1920],
  ['Häxan', '/clips/haxan.mp4', 1922],
  ['Sherlock Jr.', '/clips/sherlock-jr.mp4', 1924],
  ['Battleship Potemkin', '/clips/battleship-potemkin.mp4', 1925],
  ['The Gold Rush', '/clips/the-gold-rush.mp4', 1925],
  ['The Lost World', '/clips/the-lost-world.mp4', 1925],
  ['The Phantom of the Opera', '/clips/the-phantom-of-the-opera.mp4', 1925],
  ['The General', '/clips/the-general.mp4', 1926],
  ['Metropolis', '/clips/metropolis.mp4', 1927],
  // pendente (clipe não gerado): ['Sunrise: A Song of Two Humans', '/clips/sunrise.mp4', 1927],
  ['Steamboat Willie', '/clips/steamboat-willie.mp4', 1928],
  ['The Man Who Laughs', '/clips/the-man-who-laughs.mp4', 1928],
  ['Un Chien Andalou', '/clips/un-chien-andalou.mp4', 1929],
  ['His Girl Friday', '/clips/his-girl-friday.mp4', 1940],
  ['The Stranger', '/clips/the-stranger.mp4', 1946],
  ['Africa Screams', '/clips/africa-screams.mp4', 1949],
  // pendente (clipe não gerado): ['Fear and Desire', '/clips/fear-and-desire.mp4', 1953],
  // pendente (clipe não gerado): ['A Bucket of Blood', '/clips/a-bucket-of-blood.mp4', 1959],
  ['Safety Last!', '/clips/safety-last.mp4', 1923],
  ['The Mark of Zorro', '/clips/the-mark-of-zorro.mp4', 1920],
  // pendente (clipe não gerado): ['A Star Is Born', '/clips/a-star-is-born-1937.mp4', 1937],
  // pendente (clipe não gerado): ['Dementia 13', '/clips/dementia-13.mp4', 1963],
  // pendente (clipe não gerado): ['McLintock!', '/clips/mclintock.mp4', 1963],
  // pendente (clipe não gerado): ['Santa Claus Conquers the Martians', '/clips/santa-claus-conquers-the-martians.mp4', 1964],
  // pendente (clipe não gerado): ['Plan 9 from Outer Space', '/clips/plan-9-from-outer-space.mp4', 1957],
  // pendente (clipe não gerado): ['House on Haunted Hill', '/clips/house-on-haunted-hill.mp4', 1959],
]

export async function migrate() {
  if (!process.env.DATABASE_URL && !process.env.PGPASSWORD) {
    console.warn('[migrate] Sem DATABASE_URL/PGPASSWORD — pulando.')
    return
  }

  const client = await pool.connect()
  try {
    for (const file of MIGRATION_FILES) {
      const full = path.join(DB_DIR, file)
      if (!fs.existsSync(full)) {
        console.warn(`[migrate] Arquivo ausente: ${file}`)
        continue
      }
      const sql = fs.readFileSync(full, 'utf8')
      await client.query(sql)
      console.log(`[migrate] OK ${file}`)
    }

    const { rows: countRows } = await client.query(
      'SELECT COUNT(*)::int AS n FROM movies',
    )
    if (countRows[0].n === 0) {
      const seedPath = path.join(DB_DIR, 'seed.sql')
      if (fs.existsSync(seedPath)) {
        await client.query(fs.readFileSync(seedPath, 'utf8'))
        console.log('[migrate] OK seed.sql (catálogo vazio)')
      }
    } else {
      console.log(`[migrate] catálogo já tem ${countRows[0].n} filmes`)
    }

    try {
      const movieStats = await seedMoviesCatalog(client)
      console.log(
        `[migrate] filmes catálogo: +${movieStats.inserted} novos, ${movieStats.updated} atualizados (${movieStats.total} no dump)`,
      )
    } catch (err) {
      console.warn('[migrate] seed filmes:', err.message)
    }

    for (const [title, clipPath, year] of CLIP_BY_TITLE) {
      await client.query(
        `UPDATE movies SET clip_path = $1
         WHERE lower(title) = lower($2)
           AND ($3::int IS NULL OR year = $3::int)
           AND (clip_path IS NULL OR clip_path = '')`,
        [clipPath, title, year ?? null],
      )
    }
    await client.query(
      `UPDATE movies SET clip_path = NULL
       WHERE title = 'Night of the Living Dead'
         AND year = 1990
         AND clip_path = '/clips/night-of-the-living-dead.mp4'`,
    )
    await client.query(
      `UPDATE movies SET clip_path = '/clips/reefer-madness.mp4'
       WHERE title ILIKE 'Reefer Madness'
         AND year = 1936
         AND (clip_path IS NULL OR clip_path = '')`,
    )
    // o musical de 2005 não tem clipe próprio — não reaproveitar o de 1936
    await client.query(
      `UPDATE movies SET clip_path = NULL
       WHERE clip_path = '/clips/reefer-madness.mp4'
         AND year <> 1936`,
    )
    console.log('[migrate] clip_path atualizado')

    try {
      const charStats = await seedCharacterCatalog(client)
      console.log(
        `[migrate] personagens: +${charStats.inserted} novos, ${charStats.updated} atualizados (${charStats.total} com foto, ${charStats.pending || 0} pendentes)`,
      )
    } catch (err) {
      console.warn('[migrate] seed personagens:', err.message)
    }

    // Recortes curados (server/data/character_crops_export.json) — só preenche
    // quem está sem crop, pra não sobrescrever ajustes feitos pelo admin online.
    try {
      const cropsPath = path.join(__dirname, '../data/character_crops_export.json')
      if (fs.existsSync(cropsPath)) {
        const list = JSON.parse(fs.readFileSync(cropsPath, 'utf8')).characters || []
        let applied = 0
        for (const ch of list) {
          if (!ch.imagePath || !ch.cropJson || typeof ch.cropJson !== 'object') continue
          const { rowCount } = await client.query(
            `UPDATE characters SET crop_json = $2::jsonb
             WHERE image_path = $1
               AND (crop_json IS NULL OR crop_json = '{}'::jsonb)`,
            [ch.imagePath, JSON.stringify(ch.cropJson)],
          )
          applied += rowCount
        }
        console.log(`[migrate] recortes de personagens: ${applied} aplicados`)
      }
    } catch (err) {
      console.warn('[migrate] recortes personagens:', err.message)
    }
  } finally {
    client.release()
  }

  try {
    await seedWhoamiCatalog()
    console.log('[migrate] whoami perguntas/categorias OK')
  } catch (err) {
    console.warn('[migrate] whoami catalog:', err.message)
  }

  try {
    const poolResult = await seedWhoamiPool()
    console.log(
      `[migrate] whoami pool: ${poolResult.flaggedInDb} filmes (${poolResult.missingCount} sem match)`,
    )
  } catch (err) {
    console.warn('[migrate] whoami pool:', err.message)
  }
}

// `node src/migrate.js` no server/
const isDirect =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirect) {
  migrate()
    .then(() => {
      console.log('[migrate] concluído')
      process.exit(0)
    })
    .catch((err) => {
      console.error('[migrate] falhou:', err)
      process.exit(1)
    })
}
