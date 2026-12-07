import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  createDuel,
  duelAct,
  duelKick,
  duelLeave,
  duelReady,
  duelRematch,
  duelStart,
  fetchAutocomplete,
  fetchDuel,
  joinDuel,
  type AutocompleteItem,
  type DuelSettings,
  type DuelState,
} from '../api'
import type { AuthUser } from '../auth'
import { watchClipBoundary } from '../lib/clipPlayback'

type DuelScreenProps = {
  user: AuthUser
  initialCode?: string | null
  onBack: () => void
}

const BASE_POINTS = [100, 50, 25, 15, 10, 5]

const MODE_INFO = {
  casual: { label: 'Casual', desc: 'Pontos pelo take em que acertou. Errar não tira ponto.' },
  competitive: {
    label: 'Competitivo',
    desc: 'Bônus pra quem acerta primeiro. Chute errado custa 10 pontos.',
  },
} as const

const POOL_INFO = {
  famous: { label: 'Muito conhecidos', desc: 'Só os filmes mais famosos.' },
  popular: { label: 'Conhecidos e populares', desc: 'Famosos e médios.' },
  all: { label: 'Todo o catálogo', desc: 'Inclui filmes de nicho.' },
} as const

const DEFAULT_SETTINGS: DuelSettings = {
  mode: 'casual',
  pool: 'popular',
  rounds: 10,
  takeSeconds: 10,
  maxPlayers: 10,
}

/** Erros que significam "essa sala não é mais sua". */
const LOST_ROOM = /não está nesta sala|removido|não encontrada/i

export function DuelScreen({ user, initialCode, onBack }: DuelScreenProps) {
  const [duel, setDuel] = useState<DuelState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [offset, setOffset] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  const code = duel?.code ?? null

  function applyState(next: DuelState) {
    setOffset(next.serverNow - Date.now())
    setDuel(next)
  }

  function lose(err: unknown) {
    const msg = (err as Error).message
    setError(msg)
    if (LOST_ROOM.test(msg)) setDuel(null)
  }

  useEffect(() => {
    if (initialCode) void run(() => joinDuel(initialCode.trim().toUpperCase()))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Polling do estado da sala
  useEffect(() => {
    if (!code) return
    const id = window.setInterval(() => {
      fetchDuel(code)
        .then(applyState)
        .catch((err) => {
          if (LOST_ROOM.test((err as Error).message)) lose(err)
        })
    }, 1000)
    return () => window.clearInterval(id)
  }, [code])

  // Relógio local (alinhado ao do servidor) pros timers
  useEffect(() => {
    if (duel?.phase !== 'playing') return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [duel?.phase])

  async function run(fn: () => Promise<DuelState>) {
    setBusy(true)
    setError(null)
    try {
      applyState(await fn())
    } catch (err) {
      lose(err)
    } finally {
      setBusy(false)
    }
  }

  async function leave() {
    if (code) await duelLeave(code).catch(() => {})
    setDuel(null)
    setError(null)
  }

  if (!duel) {
    return (
      <SetupView
        user={user}
        busy={busy}
        error={error}
        onBack={onBack}
        onCreate={(s) => void run(() => createDuel(s))}
        onJoin={(c) => void run(() => joinDuel(c))}
      />
    )
  }

  return (
    <div className="min-h-0 flex-1">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-5">
        <RoomBar
          duel={duel}
          onLeave={() => {
            void leave().then(onBack)
          }}
        />

        {duel.phase === 'lobby' ? (
          <LobbyView
            duel={duel}
            busy={busy}
            onReady={(r) => void run(() => duelReady(duel.code, r))}
            onStart={() => void run(() => duelStart(duel.code))}
            onKick={(id) => void run(() => duelKick(duel.code, id))}
          />
        ) : duel.phase === 'playing' ? (
          <MatchView
            duel={duel}
            now={now + offset}
            onGuess={(g) => duelAct(duel.code, g).then((s) => (applyState(s), s))}
          />
        ) : (
          <FinishedView
            duel={duel}
            busy={busy}
            onRematch={() => void run(() => duelRematch(duel.code))}
            onLeave={() => void leave()}
          />
        )}

        {error ? <p className="text-center text-sm text-cinema-red">{error}</p> : null}
      </div>
    </div>
  )
}

/* ---------------- criar / entrar ---------------- */

function SetupView({
  user,
  busy,
  error,
  onBack,
  onCreate,
  onJoin,
}: {
  user: AuthUser
  busy: boolean
  error: string | null
  onBack: () => void
  onCreate: (s: DuelSettings) => void
  onJoin: (code: string) => void
}) {
  const [s, setS] = useState<DuelSettings>(DEFAULT_SETTINGS)
  const [codeInput, setCodeInput] = useState('')
  const set = <K extends keyof DuelSettings>(k: K, v: DuelSettings[K]) =>
    setS((prev) => ({ ...prev, [k]: v }))

  return (
    <div className="min-h-0 flex-1">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-6">
        <button
          type="button"
          onClick={onBack}
          className="self-start border border-cinema-line px-2 py-1 text-xs text-cinema-gold"
        >
          ← Lobby
        </button>
        <p className="text-center text-sm text-cinema-muted">
          Crie uma sala e mande o convite. Todo mundo vê o mesmo clipe ao mesmo
          tempo e chuta junto. O anfitrião começa quando todos estiverem prontos.
        </p>

        <div className="panel-frame flex flex-col gap-5 p-5">
          <div>
            <h1 className="font-display text-4xl text-cinema-gold">CRIAR UMA SALA</h1>
            <p className="text-xs text-cinema-muted">
              Escolha como jogar e convide seus amigos.
            </p>
          </div>

          <OptionGroup
            title="Como vocês querem jogar?"
            cols={2}
            value={s.mode}
            options={MODE_INFO}
            onChange={(v) => set('mode', v)}
          />
          <OptionGroup
            title="Quais filmes vão aparecer?"
            cols={3}
            value={s.pool}
            options={POOL_INFO}
            onChange={(v) => set('pool', v)}
          />

          <details className="border-t border-cinema-line pt-3">
            <summary className="cursor-pointer text-sm font-bold text-cinema-gold">
              Mais ajustes
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SelectField
                label="Rodadas"
                value={s.rounds}
                options={[5, 10, 15]}
                format={(n) => `${n} filmes`}
                onChange={(v) => set('rounds', v)}
              />
              <SelectField
                label="Tempo por take"
                value={s.takeSeconds}
                options={[8, 10, 15]}
                format={(n) => `${n} s`}
                onChange={(v) => set('takeSeconds', v)}
              />
              <SelectField
                label="Máximo de jogadores"
                value={s.maxPlayers}
                options={[2, 4, 6, 8, 10, 15, 20]}
                format={(n) => String(n)}
                onChange={(v) => set('maxPlayers', v)}
              />
            </div>
          </details>

          <p className="text-xs text-cinema-muted">
            {s.rounds} rodadas · {s.takeSeconds} s por take · até {s.maxPlayers} jogadores ·
            começa com filme fácil e vai ficando difícil
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => onCreate(s)}
            className="mode-btn mode-btn-primary mode-btn-inline px-4 py-3 font-display text-2xl"
          >
            CRIAR SALA
          </button>
        </div>

        <div className="panel-frame flex flex-col gap-2 p-5">
          <p className="text-sm font-bold text-white">Recebeu um convite?</p>
          <div className="flex gap-2">
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="CÓDIGO"
              className="guess-input flex-1"
              maxLength={6}
            />
            <button
              type="button"
              disabled={busy || codeInput.trim().length < 4}
              onClick={() => onJoin(codeInput.trim())}
              className="mode-btn mode-btn-inline border-cinema-gold px-4 text-cinema-gold"
            >
              ENTRAR
            </button>
          </div>
        </div>

        {error ? <p className="text-sm text-cinema-red">{error}</p> : null}
        <p className="text-xs text-cinema-muted">Logado como @{user.username}</p>
      </div>
    </div>
  )
}

function OptionGroup<K extends string>({
  title,
  cols,
  value,
  options,
  onChange,
}: {
  title: string
  cols: 2 | 3
  value: K
  options: Record<K, { label: string; desc: string }>
  onChange: (v: K) => void
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-bold text-white">{title}</p>
      <div className={`grid grid-cols-1 gap-2 ${cols === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {(Object.keys(options) as K[]).map((k) => {
          const on = k === value
          return (
            <button
              key={k}
              type="button"
              onClick={() => onChange(k)}
              aria-pressed={on}
              className={`relative border-2 px-3 py-3 text-left transition ${
                on
                  ? 'border-cinema-gold bg-cinema-gold/10'
                  : 'border-cinema-line bg-black/40 hover:border-cinema-muted'
              }`}
            >
              <span className="block text-sm font-bold text-white">{options[k].label}</span>
              <span className="mt-1 block text-[0.75rem] text-cinema-muted">
                {options[k].desc}
              </span>
              {on ? (
                <span className="absolute top-1.5 right-2 text-sm text-cinema-gold">✓</span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SelectField({
  label,
  value,
  options,
  format,
  onChange,
}: {
  label: string
  value: number
  options: number[]
  format: (n: number) => string
  onChange: (n: number) => void
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-cinema-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="border border-cinema-line bg-black/60 px-2 py-2 text-sm text-white"
      >
        {options.map((n) => (
          <option key={n} value={n}>
            {format(n)}
          </option>
        ))}
      </select>
    </label>
  )
}

/* ---------------- barra da sala ---------------- */

function RoomBar({ duel, onLeave }: { duel: DuelState; onLeave: () => void }) {
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/?duel=${duel.code}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="panel-frame flex flex-wrap items-center gap-3 p-3">
      <p className="text-xs text-cinema-muted">
        Código da sala{' '}
        <span className="ml-1 font-display text-xl tracking-widest text-white">
          {duel.code}
        </span>
      </p>
      <button
        type="button"
        onClick={() => void copy()}
        className="mode-btn mode-btn-inline border-cinema-gold px-3 py-1 text-sm text-cinema-gold"
      >
        {copied ? 'Copiado!' : 'Copiar convite'}
      </button>
      <span className="flex-1" />
      <button
        type="button"
        onClick={onLeave}
        className="border border-cinema-line px-3 py-1 text-xs text-cinema-muted hover:text-white"
      >
        Sair da sala
      </button>
    </div>
  )
}

/* ---------------- sala de espera ---------------- */

function LobbyView({
  duel,
  busy,
  onReady,
  onStart,
  onKick,
}: {
  duel: DuelState
  busy: boolean
  onReady: (ready: boolean) => void
  onStart: () => void
  onKick: (id: string) => void
}) {
  const s = duel.settings
  const me = duel.players.find((p) => p.id === duel.you)
  const allReady = duel.players.every((p) => p.ready)
  const enough = duel.players.length >= 2
  const canStart = duel.youAreHost && allReady && enough

  return (
    <>
      <div className="panel-frame grid gap-4 p-5 sm:grid-cols-[auto_1fr]">
        <div className="col-span-full flex items-center justify-between">
          <h2 className="font-display text-3xl text-cinema-gold">COMO FUNCIONA ESTA PARTIDA</h2>
          <span className="border border-cinema-gold px-2 py-0.5 text-xs text-cinema-gold">
            {MODE_INFO[s.mode].label}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Rodadas" value={String(s.rounds)} />
          <Stat label="Tempo por take" value={`${s.takeSeconds} s`} />
          <Stat label="Filmes" value={POOL_INFO[s.pool].label} small />
          <Stat label="Máx. jogadores" value={String(s.maxPlayers)} />
        </div>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-white/90">
          <li>
            Cada filme tem 6 takes. A cada {s.takeSeconds} s abre um take mais longo, e
            o clipe toca pra todo mundo ao mesmo tempo.
          </li>
          <li>
            Acertou no take 1 = {BASE_POINTS[0]} pts, take 2 = {BASE_POINTS[1]}, … take 6 ={' '}
            {BASE_POINTS[5]}. Um chute por take.
            {s.mode === 'competitive'
              ? ' Quem acerta primeiro ganha +50/+25/+10; chute errado custa 10.'
              : ' Errar não tira ponto.'}
          </li>
          <li>O primeiro filme é fácil e eles vão ficando mais difíceis.</li>
          <li>A rodada acaba quando todos acertam ou o tempo do take 6 termina.</li>
        </ol>
      </div>

      <div className="panel-frame flex flex-col gap-3 p-5">
        <h3 className="text-center font-display text-2xl text-white">
          JOGADORES ({duel.players.length}/{s.maxPlayers})
        </h3>
        <ul className="flex flex-col gap-1">
          {duel.players.map((p) => (
            <li
              key={p.id}
              className={`flex items-center gap-3 border px-3 py-2 ${
                p.id === duel.you ? 'border-cinema-cyan/60 bg-cinema-cyan/10' : 'border-cinema-line'
              }`}
            >
              <span className="flex-1 font-semibold text-white">
                @{p.username}
                {p.isHost ? <span className="ml-2 text-cinema-gold">♛</span> : null}
              </span>
              <span className={p.ready ? 'text-green-400' : 'text-cinema-muted'}>
                {p.ready ? '✓ pronto' : 'esperando'}
              </span>
              {duel.youAreHost && !p.isHost ? (
                <button
                  type="button"
                  onClick={() => onKick(p.id)}
                  className="border border-cinema-line px-2 text-cinema-muted hover:text-cinema-red"
                  aria-label={`Remover ${p.username}`}
                >
                  ×
                </button>
              ) : null}
            </li>
          ))}
        </ul>

        {duel.youAreHost ? (
          <>
            <button
              type="button"
              disabled={!canStart || busy}
              onClick={onStart}
              className="mode-btn mode-btn-primary mode-btn-inline px-4 py-3 font-display text-2xl disabled:opacity-40"
            >
              COMEÇAR
            </button>
            <p className="text-center text-xs text-cinema-muted">
              {!enough
                ? 'Mande o convite: precisa de pelo menos 2 jogadores.'
                : !allReady
                  ? 'Esperando todos ficarem prontos…'
                  : 'Todos prontos. Você pode começar.'}
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onReady(!me?.ready)}
              className={`mode-btn mode-btn-inline px-4 py-3 font-display text-2xl ${
                me?.ready ? 'border-cinema-line text-cinema-muted' : 'mode-btn-primary'
              }`}
            >
              {me?.ready ? 'NÃO ESTOU PRONTO' : 'ESTOU PRONTO'}
            </button>
            <p className="text-center text-xs text-cinema-muted">
              O anfitrião começa quando todos estiverem prontos.
            </p>
          </>
        )}
      </div>
    </>
  )
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="border border-cinema-line bg-black/40 px-3 py-2 text-center">
      <p className="text-[0.6875rem] text-cinema-muted">{label}</p>
      <p className={`font-display text-cinema-gold ${small ? 'text-base leading-tight' : 'text-2xl'}`}>
        {value}
      </p>
    </div>
  )
}

/* ---------------- partida ---------------- */

function MatchView({
  duel,
  now,
  onGuess,
}: {
  duel: DuelState
  now: number
  onGuess: (guess: string) => Promise<DuelState>
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const unwatchRef = useRef<(() => void) | null>(null)
  const guessRef = useRef<HTMLInputElement>(null)
  const suggestTimer = useRef<number | null>(null)
  const [guess, setGuess] = useState('')
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [sending, setSending] = useState(false)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const startAt = duel.roundStartAt ?? 0
  const revealed = duel.reveal != null
  const take =
    revealed || now < startAt
      ? 0
      : Math.min(duel.takes, Math.floor((now - startAt) / duel.takeMs) + 1)
  const takeProgress =
    take > 0 ? Math.min(1, (now - startAt - (take - 1) * duel.takeMs) / duel.takeMs) : 0
  const guessedThisTake = duel.myRound.wrongTakes.includes(take)
  const canGuess = take > 0 && !revealed && !duel.myRound.correct && !guessedThisTake

  function playClip(seconds: number) {
    const video = videoRef.current
    if (!video || duel.media?.type !== 'video') return
    unwatchRef.current?.()
    try {
      video.currentTime = 0
    } catch {
      /* seek race */
    }
    unwatchRef.current = watchClipBoundary(video, { startAt: 0, endSeconds: seconds })
    void video.play().catch(() => {})
  }

  // Novo take → toca pra todo mundo ao mesmo tempo
  useEffect(() => {
    if (take > 0) playClip(take)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duel.round, take])

  // Nova rodada → limpa o campo
  useEffect(() => {
    setGuess('')
    setFeedback(null)
    setSuggestions([])
    return () => unwatchRef.current?.()
  }, [duel.round])

  useEffect(() => {
    if (canGuess) guessRef.current?.focus()
  }, [canGuess])

  function queueAutocomplete(value: string) {
    if (suggestTimer.current) window.clearTimeout(suggestTimer.current)
    suggestTimer.current = window.setTimeout(() => {
      fetchAutocomplete(value)
        .then((res) => {
          setSuggestions(res.suggestions)
          setShowSuggestions(res.suggestions.length > 0)
        })
        .catch(() => setShowSuggestions(false))
    }, 120)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const typed = guess.trim()
    if (!typed || !canGuess || sending) return
    setSending(true)
    setShowSuggestions(false)
    try {
      const res = await onGuess(typed)
      if (res.guessResult?.correct) {
        setFeedback({ ok: true, text: `Acertou! +${res.guessResult.points}` })
      } else {
        setFeedback({
          ok: false,
          text:
            take < duel.takes
              ? `Errou. Chute de novo no take ${take + 1}.`
              : 'Errou o último chute.',
        })
      }
      setGuess('')
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message })
    } finally {
      setSending(false)
    }
  }

  const secs = (ms: number) => Math.max(0, Math.ceil(ms / 1000))
  const ranked = [...duel.players].sort((a, b) => b.score - a.score)

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_15rem]">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm">
          <p className="font-display text-xl text-white">
            FILME {duel.round + 1}/{duel.roundsTotal}
          </p>
          <p className="text-cinema-muted">
            {take > 0 ? (
              <>
                Take <span className="font-bold text-cinema-gold">{take}/{duel.takes}</span> ·
                vale {BASE_POINTS[take - 1]} pts
              </>
            ) : null}
          </p>
        </div>

        <div className="h-1.5 w-full bg-black/60">
          <div
            className="h-full bg-cinema-gold transition-[width] duration-200"
            style={{ width: `${takeProgress * 100}%` }}
          />
        </div>

        <div className="panel-frame overflow-hidden p-0">
          <div className="film-grain relative aspect-video w-full bg-black">
            {duel.media?.type === 'video' ? (
              <video
                key={duel.media.url}
                ref={videoRef}
                src={duel.media.url}
                muted
                playsInline
                preload="auto"
                className="absolute inset-0 h-full w-full object-contain"
              />
            ) : duel.media ? (
              <img src={duel.media.url} alt="" className="absolute inset-0 h-full w-full object-contain" />
            ) : null}

            {take === 0 && !revealed ? (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-black/85">
                <p className="text-sm text-cinema-muted">Filme {duel.round + 1}</p>
                <p className="font-display text-6xl text-cinema-gold">{secs(startAt - now) || '…'}</p>
              </div>
            ) : null}

            {revealed && duel.reveal ? (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/85 p-4 text-center">
                {duel.reveal.posterUrl ? (
                  <img src={duel.reveal.posterUrl} alt="" className="h-32 border border-cinema-gold object-cover" />
                ) : null}
                <p className="text-lg text-white">
                  {duel.reveal.titlePt || duel.reveal.title}
                  {duel.reveal.year ? ` (${duel.reveal.year})` : ''}
                </p>
                <p className={duel.myRound.correct ? 'text-green-400' : 'text-cinema-red'}>
                  {duel.myRound.correct
                    ? `Você acertou no take ${duel.myRound.take} (${duel.myRound.points >= 0 ? '+' : ''}${duel.myRound.points})`
                    : 'Você não acertou este'}
                </p>
                <p className="text-xs text-cinema-muted">
                  {duel.isLastRound ? 'Resultado final' : 'Próximo filme'} em{' '}
                  {secs((duel.nextRoundAt ?? now) - now)} s
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={take === 0 || revealed}
            onClick={() => playClip(take)}
            className="border border-cinema-line px-3 py-1 text-xs text-cinema-gold disabled:opacity-40"
          >
            ↻ Rever take
          </button>
          {duel.attribution ? (
            <p className="truncate text-[0.6875rem] text-cinema-muted">{duel.attribution}</p>
          ) : null}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <input
              ref={guessRef}
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value)
                queueAutocomplete(e.target.value)
              }}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
              disabled={!canGuess || sending}
              autoComplete="off"
              placeholder={
                duel.myRound.correct
                  ? 'Você já acertou! Espere os outros…'
                  : guessedThisTake
                    ? `Espere o take ${take + 1}…`
                    : 'Digite o filme…'
              }
              className="guess-input w-full"
            />
            {showSuggestions && canGuess ? (
              <ul className="absolute right-0 bottom-full left-0 z-30 mb-1 max-h-56 overflow-auto border-2 border-cinema-gold bg-[#0a060c] shadow-xl">
                {suggestions.map((item) => (
                  <li key={`${item.title}-${item.year}`}>
                    <button
                      type="button"
                      className="block w-full px-3 py-2 text-left text-sm text-white hover:bg-cinema-red/80"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setGuess(item.titlePt || item.title)
                        setShowSuggestions(false)
                        guessRef.current?.focus()
                      }}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={!canGuess || sending || !guess.trim()}
            className="mode-btn mode-btn-primary mode-btn-inline px-5 py-2 font-display text-xl disabled:opacity-40"
          >
            CHUTAR
          </button>
        </form>
        {feedback ? (
          <p className={`text-center text-sm ${feedback.ok ? 'text-green-400' : 'text-cinema-red'}`}>
            {feedback.text}
          </p>
        ) : null}
      </div>

      <aside className="panel-frame h-fit p-3">
        <p className="mb-2 text-xs font-bold tracking-widest text-cinema-muted uppercase">Placar</p>
        <ol className="flex flex-col gap-1">
          {ranked.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center gap-2 px-2 py-1 text-sm ${
                p.id === duel.you ? 'bg-cinema-cyan/10' : ''
              }`}
            >
              <span className="w-4 text-cinema-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-white">@{p.username}</span>
              {p.correct ? (
                <span className="text-xs text-green-400" title={`Acertou no take ${p.correctTake}`}>
                  ✓{p.correctTake}
                </span>
              ) : null}
              <span className="font-display text-lg text-cinema-cyan">{p.score}</span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  )
}

/* ---------------- fim ---------------- */

function FinishedView({
  duel,
  busy,
  onRematch,
  onLeave,
}: {
  duel: DuelState
  busy: boolean
  onRematch: () => void
  onLeave: () => void
}) {
  const ranked = [...duel.players].sort((a, b) => b.score - a.score)
  const top = ranked[0]?.score ?? 0
  const winners = ranked.filter((p) => p.score === top)
  const iWon = winners.some((p) => p.id === duel.you)

  return (
    <div className="flex flex-col gap-4">
      <div className="panel-frame flex flex-col items-center gap-3 p-5 text-center">
        <p className="font-display text-5xl text-cinema-gold">FIM DE JOGO</p>
        <p className="text-white">
          {ranked.length < 2
            ? 'Todo mundo saiu da sala.'
            : winners.length > 1
              ? `Empate${iWon ? ' — você está nele!' : '.'}`
              : iWon
                ? 'Você venceu!'
                : `@${winners[0].username} venceu.`}
        </p>
        <ol className="flex w-full max-w-sm flex-col gap-1">
          {ranked.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center gap-3 border px-3 py-2 ${
                p.id === duel.you ? 'border-cinema-cyan/60' : 'border-cinema-line'
              }`}
            >
              <span className="w-5 text-cinema-muted">{i + 1}º</span>
              <span className="flex-1 text-left text-white">@{p.username}</span>
              <span className="font-display text-xl text-cinema-cyan">{p.score}</span>
            </li>
          ))}
        </ol>
        <div className="flex gap-2">
          {duel.youAreHost ? (
            <button
              type="button"
              disabled={busy}
              onClick={onRematch}
              className="mode-btn mode-btn-primary mode-btn-inline px-4 py-2 font-display text-xl"
            >
              JOGAR DE NOVO
            </button>
          ) : (
            <p className="self-center text-xs text-cinema-muted">
              O anfitrião pode abrir outra partida nesta sala.
            </p>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="border border-cinema-line px-3 py-2 text-sm text-cinema-muted hover:text-white"
          >
            Sair
          </button>
        </div>
      </div>

      {duel.films?.length ? (
        <div className="panel-frame p-4">
          <p className="mb-2 text-xs font-bold tracking-widest text-cinema-muted uppercase">
            Filmes da partida
          </p>
          <ol className="flex flex-col gap-2">
            {duel.films.map((f, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                {f.posterUrl ? (
                  <img src={f.posterUrl} alt="" className="h-12 w-8 border border-cinema-line object-cover" />
                ) : null}
                <span className="flex-1 text-white">
                  {f.titlePt || f.title}
                  {f.year ? <span className="text-cinema-muted"> ({f.year})</span> : null}
                </span>
                <span className="text-right text-xs text-cinema-muted">
                  {f.winners.length
                    ? f.winners.map((w) => `@${w.username} (take ${w.take})`).join(', ')
                    : 'ninguém acertou'}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  )
}
