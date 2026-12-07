/**
 * Multiplayer em sala: vários jogadores veem o mesmo take ao mesmo tempo e
 * chutam simultaneamente. O relógio é do servidor: cada rodada tem 6 takes de
 * `takeSeconds`; o estado avança "preguiçosamente" a cada leitura (tick).
 *
 * Tudo fica no jsonb `duels.state` (v: 2). Salas antigas (duelo por turnos)
 * não têm `v` e são tratadas como inexistentes.
 */
import crypto from 'node:crypto'
import { pool, query } from './db.js'
import { BASE_POINTS } from './scoring.js'
import { matchesTitle } from './normalize.js'
import { classifyPool } from './endlessDifficulty.js'

export const TAKES = 6
const START_DELAY_MS = 4000
const REVEAL_MS = 7000
const WRONG_PENALTY = 10
const FIRST_BONUS = [50, 25, 10]
const MAX_PLAYERS_LIMIT = 20

const OPTIONS = {
  mode: ['casual', 'competitive'],
  pool: ['famous', 'popular', 'all'],
  rounds: [5, 10, 15],
  takeSeconds: [8, 10, 15],
}

const POOL_TIERS = {
  famous: ['easy'],
  popular: ['easy', 'mid'],
  all: ['easy', 'mid', 'hard'],
}
const TIER_RANK = { easy: 0, mid: 1, hard: 2 }

function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}

export function normalizeSettings(raw = {}) {
  const pick = (key, fallback) => {
    const v = key === 'mode' || key === 'pool' ? raw[key] : Number(raw[key])
    return OPTIONS[key].includes(v) ? v : fallback
  }
  const maxPlayers = Math.round(Number(raw.maxPlayers))
  return {
    mode: pick('mode', 'casual'),
    pool: pick('pool', 'popular'),
    rounds: pick('rounds', 10),
    takeSeconds: pick('takeSeconds', 10),
    maxPlayers:
      Number.isFinite(maxPlayers) && maxPlayers >= 2
        ? Math.min(maxPlayers, MAX_PLAYERS_LIMIT)
        : 10,
  }
}

function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 6; i++) out += alphabet[crypto.randomInt(alphabet.length)]
  return out
}

/**
 * Filmes da partida em ordem de dificuldade: o pool permitido é ordenado do
 * mais fácil pro mais difícil e dividido em `rounds` fatias; sorteia um de
 * cada fatia. Rodada 1 = filme óbvio, última = o mais difícil da seleção.
 */
export async function pickRoomMovies(settings, db = query) {
  const { rows } = await db(
    `SELECT id::text AS movie_id, title, year,
            (cast_json -> '_tmdb' ->> 'vote_count')::numeric AS votes
     FROM (
       SELECT DISTINCT ON (clip_path) id, title, year, cast_json
       FROM movies
       WHERE clip_path IS NOT NULL AND clip_path <> ''
       ORDER BY clip_path, year ASC NULLS LAST
     ) one_per_clip`,
  )
  if (!rows.length) throw httpError(500, 'Sem filmes com clipe no catálogo')

  const tierOf = classifyPool('classic', rows)
  const allowed = POOL_TIERS[settings.pool] || POOL_TIERS.popular
  let candidates = rows.filter((r) => allowed.includes(tierOf.get(r)))
  if (candidates.length < settings.rounds) candidates = rows

  candidates.sort((a, b) => {
    const t = TIER_RANK[tierOf.get(a)] - TIER_RANK[tierOf.get(b)]
    if (t) return t
    return (Number(b.votes) || 0) - (Number(a.votes) || 0)
  })

  const n = Math.min(settings.rounds, candidates.length)
  const picked = []
  for (let i = 0; i < n; i++) {
    const from = Math.floor((i * candidates.length) / n)
    const to = Math.max(from + 1, Math.floor(((i + 1) * candidates.length) / n))
    picked.push(candidates[from + crypto.randomInt(to - from)].movie_id)
  }
  return picked
}

async function loadMovies(ids, db = query) {
  if (!ids.length) return new Map()
  const { rows } = await db(
    `SELECT id::text AS id, title, title_pt, year, aliases, poster_path,
            clip_path, attribution
     FROM movies WHERE id = ANY($1::uuid[])`,
    [ids],
  )
  return new Map(rows.map((r) => [r.id, r]))
}

/* ---------------- relógio da rodada ---------------- */

function takeMs(state) {
  return state.settings.takeSeconds * 1000
}

export function currentTake(state, now) {
  if (state.phase !== 'playing' || now < state.roundStartAt) return 0
  const k = Math.floor((now - state.roundStartAt) / takeMs(state)) + 1
  return Math.min(TAKES, k)
}

function allCorrect(state) {
  return (
    state.players.length > 0 &&
    state.players.every((p) => state.results[p.id]?.correct)
  )
}

/** Avança o estado até `now`. Devolve true se mudou algo. */
function tick(state, now) {
  let changed = false
  for (let guard = 0; guard < 100 && state.phase === 'playing'; guard++) {
    if (!state.revealed) {
      const end = state.roundEndAt ?? state.roundStartAt + TAKES * takeMs(state)
      if (now < end) break
      state.roundEndAt = end
      state.revealed = true
      state.history[state.round] = state.results
      changed = true
      continue
    }
    const next = state.roundEndAt + REVEAL_MS
    if (now < next) break
    if (state.round + 1 >= state.movieIds.length) {
      state.phase = 'finished'
      state.finishedAt = next
    } else {
      state.round += 1
      state.roundStartAt = next
      state.roundEndAt = null
      state.revealed = false
      state.results = {}
    }
    changed = true
  }
  return changed
}

function statusOf(state) {
  if (state.phase === 'lobby') return 'waiting'
  return state.phase
}

/* ---------------- acesso ao banco ---------------- */

function isRoom(row) {
  return row && row.state && row.state.v === 2
}

async function readRoom(code) {
  const { rows } = await query(
    `SELECT id, code, state FROM duels WHERE upper(code) = upper($1)`,
    [code],
  )
  return isRoom(rows[0]) ? rows[0] : null
}

/**
 * Lê a sala com lock, roda `fn(state, ctx)` (que muta o state) e grava.
 * Serializa chutes simultâneos de vários jogadores.
 */
async function withRoom(code, fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const { rows } = await client.query(
      `SELECT id, code, state FROM duels WHERE upper(code) = upper($1) FOR UPDATE`,
      [code],
    )
    const row = rows[0]
    if (!isRoom(row)) throw httpError(404, 'Sala não encontrada')
    const state = row.state
    const now = Date.now()
    tick(state, now)
    const db = (text, params) => client.query(text, params)
    const extra = await fn(state, { now, db })
    await client.query(
      `UPDATE duels
       SET state = $2::jsonb, status = $3, host_id = $4, updated_at = now()
       WHERE id = $1`,
      [row.id, JSON.stringify(state), statusOf(state), state.hostId],
    )
    await client.query('COMMIT')
    return { room: { ...row, state }, extra }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    client.release()
  }
}

/** Leitura: só pega lock se o relógio tiver avançado a fase. */
export async function getRoom(code) {
  const row = await readRoom(code)
  if (!row) throw httpError(404, 'Sala não encontrada')
  const probe = structuredClone(row.state)
  if (!tick(probe, Date.now())) return row
  return (await withRoom(code, () => null)).room
}

function findPlayer(state, userId) {
  return state.players.find((p) => p.id === String(userId)) || null
}

export function isMember(room, userId) {
  return Boolean(findPlayer(room.state, userId))
}

function requireMember(state, userId) {
  const p = findPlayer(state, userId)
  if (!p) throw httpError(403, 'Você não está nesta sala')
  return p
}

function requireHost(state, userId) {
  requireMember(state, userId)
  if (state.hostId !== String(userId)) {
    throw httpError(403, 'Só o anfitrião pode fazer isso')
  }
}

/* ---------------- ações ---------------- */

export async function createRoom({ hostId, hostUsername, settings }) {
  const state = {
    v: 2,
    settings: normalizeSettings(settings),
    hostId: String(hostId),
    players: [{ id: String(hostId), username: hostUsername, ready: true, score: 0 }],
    kicked: [],
    phase: 'lobby',
    movieIds: [],
    round: 0,
    roundStartAt: null,
    roundEndAt: null,
    revealed: false,
    results: {},
    history: [],
  }

  for (let i = 0; i < 8; i++) {
    const code = makeCode()
    const { rows } = await query(
      `INSERT INTO duels (code, status, host_id, state)
       VALUES ($1, 'waiting', $2, $3::jsonb)
       ON CONFLICT (code) DO NOTHING
       RETURNING id, code, state`,
      [code, hostId, JSON.stringify(state)],
    )
    if (rows[0]) return rows[0]
  }
  throw httpError(500, 'Não consegui gerar um código de sala')
}

export async function joinRoom(code, { userId, username }) {
  return (
    await withRoom(code, (state) => {
      const uid = String(userId)
      if (findPlayer(state, uid)) return
      if (state.kicked.includes(uid)) {
        throw httpError(403, 'Você foi removido desta sala')
      }
      if (state.phase !== 'lobby') {
        throw httpError(409, 'A partida já começou')
      }
      if (state.players.length >= state.settings.maxPlayers) {
        throw httpError(409, 'Sala cheia')
      }
      state.players.push({ id: uid, username, ready: false, score: 0 })
    })
  ).room
}

export async function setReady(code, userId, ready) {
  return (
    await withRoom(code, (state) => {
      const p = requireMember(state, userId)
      if (state.phase !== 'lobby') throw httpError(409, 'A partida já começou')
      p.ready = Boolean(ready)
    })
  ).room
}

export async function startRoom(code, userId) {
  return (
    await withRoom(code, async (state, { now, db }) => {
      requireHost(state, userId)
      if (state.phase !== 'lobby') throw httpError(409, 'A partida já começou')
      if (state.players.length < 2) {
        throw httpError(409, 'Precisa de pelo menos 2 jogadores')
      }
      if (state.players.some((p) => p.id !== state.hostId && !p.ready)) {
        throw httpError(409, 'Nem todos estão prontos')
      }
      state.movieIds = await pickRoomMovies(state.settings, db)
      state.players.forEach((p) => {
        p.score = 0
      })
      state.phase = 'playing'
      state.round = 0
      state.roundStartAt = now + START_DELAY_MS
      state.roundEndAt = null
      state.revealed = false
      state.results = {}
      state.history = []
    })
  ).room
}

function removePlayer(state, uid, now) {
  state.players = state.players.filter((p) => p.id !== uid)
  if (!state.players.length) {
    state.phase = 'finished'
    state.finishedAt = now
    return
  }
  if (state.hostId === uid) state.hostId = state.players[0].id
  if (
    state.phase === 'playing' &&
    !state.revealed &&
    now >= state.roundStartAt &&
    allCorrect(state)
  ) {
    state.roundEndAt = now
  }
}

export async function kickPlayer(code, userId, targetId) {
  return (
    await withRoom(code, (state, { now }) => {
      requireHost(state, userId)
      const target = String(targetId)
      if (target === state.hostId) throw httpError(400, 'Você não pode se remover')
      if (!findPlayer(state, target)) return
      state.kicked.push(target)
      removePlayer(state, target, now)
    })
  ).room
}

export async function leaveRoom(code, userId) {
  await withRoom(code, (state, { now }) => {
    const uid = String(userId)
    if (!findPlayer(state, uid)) return
    removePlayer(state, uid, now)
  })
}

export async function rematchRoom(code, userId) {
  return (
    await withRoom(code, (state) => {
      requireHost(state, userId)
      if (state.phase !== 'finished') throw httpError(409, 'A partida não acabou')
      state.phase = 'lobby'
      state.movieIds = []
      state.round = 0
      state.roundStartAt = null
      state.roundEndAt = null
      state.revealed = false
      state.results = {}
      state.history = []
      state.players.forEach((p) => {
        p.score = 0
        p.ready = p.id === state.hostId
      })
    })
  ).room
}

export async function guessInRoom(code, userId, guess) {
  const typed = String(guess || '').trim()
  if (!typed) throw httpError(400, 'Digite um filme')

  return withRoom(code, async (state, { now, db }) => {
    const me = requireMember(state, userId)
    if (state.phase !== 'playing' || state.revealed) {
      throw httpError(409, 'Rodada encerrada')
    }
    const take = currentTake(state, now)
    if (take < 1) throw httpError(409, 'A rodada ainda não começou')

    const r = (state.results[me.id] ||= {
      correct: false,
      take: null,
      points: 0,
      wrongTakes: [],
    })
    if (r.correct) throw httpError(409, 'Você já acertou este filme')
    if (r.wrongTakes.includes(take)) {
      throw httpError(
        409,
        take < TAKES
          ? `Você já chutou neste take. Espere o take ${take + 1}.`
          : 'Você já usou o chute do último take.',
      )
    }

    const movieId = state.movieIds[state.round]
    const movie = (await loadMovies([movieId], db)).get(movieId)
    if (!movie) throw httpError(500, 'Filme não encontrado')

    if (matchesTitle(typed, movie)) {
      const order = Object.values(state.results).filter((x) => x.correct).length
      const base = BASE_POINTS[take - 1] ?? 5
      const bonus =
        state.settings.mode === 'competitive' ? (FIRST_BONUS[order] ?? 0) : 0
      r.correct = true
      r.take = take
      r.order = order
      r.points += base + bonus
      me.score += base + bonus
      if (allCorrect(state)) state.roundEndAt = now
      return { correct: true, points: base + bonus }
    }

    r.wrongTakes.push(take)
    if (state.settings.mode === 'competitive') {
      const loss = Math.min(WRONG_PENALTY, me.score)
      me.score -= loss
      r.points -= loss
    }
    return { correct: false }
  })
}

/* ---------------- resposta pro cliente ---------------- */

function revealOf(movie) {
  return movie
    ? {
        title: movie.title,
        titlePt: movie.title_pt,
        year: movie.year,
        posterUrl: movie.poster_path,
      }
    : null
}

export async function serializeRoom(room, viewerId) {
  const state = room.state
  const now = Date.now()
  const viewer = String(viewerId)

  const ids =
    state.phase === 'finished'
      ? state.movieIds.slice(0, state.history.length)
      : state.phase === 'playing'
        ? [state.movieIds[state.round]]
        : []
  const movies = await loadMovies(ids)
  const current =
    state.phase === 'playing' ? movies.get(state.movieIds[state.round]) : null

  const players = state.players.map((p) => {
    const r = state.results[p.id]
    return {
      id: p.id,
      username: p.username,
      score: p.score,
      ready: p.id === state.hostId || p.ready,
      isHost: p.id === state.hostId,
      correct: Boolean(r?.correct),
      correctTake: r?.correct ? r.take : null,
      roundPoints: r?.points ?? 0,
    }
  })

  const mine = state.results[viewer]

  return {
    code: room.code,
    phase: state.phase,
    serverNow: now,
    settings: state.settings,
    you: viewer,
    youAreHost: state.hostId === viewer,
    players,
    round: state.round,
    roundsTotal: state.phase === 'lobby' ? state.settings.rounds : state.movieIds.length,
    takes: TAKES,
    takeMs: takeMs(state),
    roundStartAt: state.roundStartAt,
    roundEndAt: state.revealed ? state.roundEndAt : null,
    nextRoundAt: state.revealed ? state.roundEndAt + REVEAL_MS : null,
    isLastRound: state.round + 1 >= state.movieIds.length,
    myRound: {
      correct: Boolean(mine?.correct),
      take: mine?.correct ? mine.take : null,
      points: mine?.points ?? 0,
      wrongTakes: mine?.wrongTakes ?? [],
    },
    media:
      current?.clip_path
        ? { type: 'video', url: current.clip_path }
        : current
          ? { type: 'image', url: current.poster_path }
          : null,
    attribution: current?.attribution || null,
    reveal: state.phase === 'playing' && state.revealed ? revealOf(current) : null,
    films:
      state.phase === 'finished'
        ? ids.map((id, i) => ({
            ...revealOf(movies.get(id)),
            winners: Object.entries(state.history[i] || {})
              .filter(([, r]) => r.correct)
              .sort((a, b) => a[1].order - b[1].order)
              .map(([pid, r]) => ({
                username:
                  state.players.find((p) => p.id === pid)?.username || '—',
                take: r.take,
              })),
          }))
        : null,
  }
}
