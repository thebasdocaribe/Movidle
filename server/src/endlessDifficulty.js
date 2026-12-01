/**
 * Dificuldade progressiva do infinito (maratona): começa com filme óbvio e
 * endurece conforme a sequência de acertos. Errou → sequência zera → volta ao fácil.
 */

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { query } from './db.js'

/** Sequência mínima pra entrar em cada faixa. */
export const ENDLESS_TIER_FROM = { mid: 10, hard: 25, elite: 40 }

const TIERS = ['easy', 'mid', 'hard']

/** `elite` só existe no Poster (pool de milhares de filmes). */
export function tierForStreak(streak, { elite = false } = {}) {
  const s = Math.max(0, Number(streak) || 0)
  if (s < ENDLESS_TIER_FROM.mid) return 'easy'
  if (s < ENDLESS_TIER_FROM.hard) return 'mid'
  if (elite && s >= ENDLESS_TIER_FROM.elite) return 'elite'
  return 'hard'
}

/**
 * Sequência atual no infinito. Logado: a do banco (a mesma das conquistas,
 * não dá pra burlar mandando streak=0). Convidado: a que o cliente manda.
 */
export async function resolveEndlessStreak(req, mode) {
  if (req.user?.id) {
    const { rows } = await query(
      `SELECT endless_streak FROM user_progress WHERE user_id = $1 AND mode = $2`,
      [req.user.id, mode],
    )
    return Math.max(0, Number(rows[0]?.endless_streak) || 0)
  }
  const n = Number.parseInt(String(req.query.streak ?? ''), 10)
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100000) : 0
}

const OVERRIDES_PATH = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../data/endless_difficulty_overrides.json',
)

let overridesCache = null
function loadOverrides() {
  if (overridesCache) return overridesCache
  try {
    overridesCache = JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf8'))
  } catch {
    overridesCache = {}
  }
  return overridesCache
}

function overrideFor(mode, title, year) {
  const t = loadOverrides()[mode]?.[`${title}|${year}`]
  return TIERS.includes(t) ? t : null
}

/**
 * Classifica o pool em terços por votos TMDB (mais votado = mais fácil),
 * respeitando o override manual. Itens: { title, year, votes }.
 */
export function classifyPool(mode, items) {
  const ranked = [...items].sort(
    (a, b) => (Number(b.votes) || 0) - (Number(a.votes) || 0),
  )
  const n = ranked.length
  const tierOf = new Map()
  ranked.forEach((item, i) => {
    const forced = overrideFor(mode, item.title, item.year)
    const auto = i < n / 3 ? 'easy' : i < (2 * n) / 3 ? 'mid' : 'hard'
    tierOf.set(item, forced || auto)
  })
  return tierOf
}

/** Ordem de fallback quando a faixa esgotou (já jogou todos dela). */
const FALLBACK = {
  easy: ['easy', 'mid', 'hard'],
  mid: ['mid', 'hard', 'easy'],
  hard: ['hard', 'mid', 'easy'],
}

/**
 * Sorteia da faixa pedida; se vazia, da vizinha. Faixas calculadas sobre o
 * `pool` inteiro (pra não promover médio a fácil quando os fáceis acabam);
 * `available` = subconjunto do pool ainda não jogado.
 */
export function pickByTier(mode, pool, available, tier) {
  if (!available.length) return { item: null, tier }
  const tierOf = classifyPool(mode, pool)
  for (const t of FALLBACK[tier] || FALLBACK.easy) {
    const bucket = available.filter((it) => tierOf.get(it) === t)
    if (bucket.length) {
      return { item: bucket[crypto.randomInt(bucket.length)], tier: t }
    }
  }
  return { item: available[crypto.randomInt(available.length)], tier }
}
