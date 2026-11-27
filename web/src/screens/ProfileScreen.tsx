import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  fetchPublicProfile,
  updateProfile,
  type Achievement,
  type PublicProfile,
} from '../api'
import type { AuthUser } from '../auth'
import {
  CinemaIcon,
  cinemaIconForAchievement,
  difficultyForAchievement,
} from '../components/CinemaIcon'
import { DIFFICULTY_LABEL, formatRarity } from '../data/oscars'

type ProfileScreenProps = {
  /** username a abrir; null = próprio (se logado) */
  username: string | null
  viewer: AuthUser | null
  onBack: () => void
  onSaved?: (user: AuthUser) => void
  onOpenOscars?: () => void
}

function avatarFallback(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1a0a12&color=ffc44d&size=160&bold=true`
}

/** Reduz avatar pra ~256px JPEG — evita 413 no /api/me/profile. */
function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const max = 256
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * scale))
      const h = Math.max(1, Math.round(img.naturalHeight * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Canvas indisponível'))
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      let quality = 0.85
      let dataUrl = canvas.toDataURL('image/jpeg', quality)
      while (dataUrl.length > 220_000 && quality > 0.45) {
        quality -= 0.1
        dataUrl = canvas.toDataURL('image/jpeg', quality)
      }
      resolve(dataUrl)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Não deu pra ler a imagem'))
    }
    img.src = url
  })
}

function CameraIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 8.5h2.2l1.1-2h8.4l1.1 2H19.5A1.5 1.5 0 0 1 21 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5V10a1.5 1.5 0 0 1 1.5-1.5z"
      />
      <circle cx="12" cy="13.5" r="3.2" />
    </svg>
  )
}

function tierRank(a: Achievement) {
  const d = difficultyForAchievement(a)
  if (d === 'legendary') return 0
  if (d === 'hard') return 1
  if (d === 'medium') return 2
  return 3
}

export function ProfileScreen({
  username,
  viewer,
  onBack,
  onSaved,
  onOpenOscars,
}: ProfileScreenProps) {
  const target = username || viewer?.username || null
  const isOwn = Boolean(
    viewer && target && viewer.username.toLowerCase() === target.toLowerCase(),
  )
  const fileRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const [editUsername, setEditUsername] = useState('')
  const [bio, setBio] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  useEffect(() => {
    if (!target) {
      setLoadError('Perfil não encontrado')
      setLoading(false)
      return
    }
    setLoading(true)
    setLoadError(null)
    setEditing(false)
    void fetchPublicProfile(target)
      .then((res) => {
        setProfile(res.profile)
        setEditUsername(res.profile.username)
        setBio(res.profile.bio || '')
        setAvatarUrl(res.profile.avatarUrl || '')
      })
      .catch((err) => setLoadError((err as Error).message))
      .finally(() => setLoading(false))
  }, [target])

  function applyUser(u: AuthUser) {
    onSaved?.(u)
    setAvatarUrl(u.avatarUrl || '')
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            username: u.username,
            displayName: u.displayName,
            bio: u.bio || '',
            avatarUrl: u.avatarUrl || null,
          }
        : prev,
    )
  }

  async function persistAvatar(dataUrl: string) {
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      const res = await updateProfile({ avatarUrl: dataUrl })
      applyUser(res.user)
      setInfo('Foto atualizada')
    } catch (err) {
      setError((err as Error).message)
      setAvatarUrl(profile?.avatarUrl || '')
    } finally {
      setBusy(false)
    }
  }

  async function onFile(file: File | null) {
    if (!file || !isOwn) return
    if (!file.type.startsWith('image/')) {
      setError('Escolha uma imagem')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const dataUrl = await compressAvatarFile(file)
      setAvatarUrl(dataUrl)
      if (editing) {
        setBusy(false)
        return
      }
      await persistAvatar(dataUrl)
    } catch (err) {
      setError((err as Error).message || 'Falha ao processar a foto')
      setBusy(false)
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!isOwn) return
    setBusy(true)
    setError(null)
    setInfo(null)
    try {
      const res = await updateProfile({
        username: editUsername.trim(),
        displayName: editUsername.trim(),
        bio,
        avatarUrl: avatarUrl || null,
      })
      applyUser(res.user)
      setInfo('Perfil salvo')
      setEditing(false)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const avatar =
    avatarUrl ||
    profile?.avatarUrl ||
    avatarFallback(profile?.displayName || profile?.username || 'U')

  const achievements: Achievement[] = profile?.achievements || []
  const unlocked = useMemo(
    () =>
      achievements
        .filter((a) => !a.locked)
        .sort((a, b) => tierRank(a) - tierRank(b) || a.title.localeCompare(b.title)),
    [achievements],
  )
  const total = achievements.length
  const unlockedCount = unlocked.length
  const platinumPct = total > 0 ? Math.round((unlockedCount / total) * 100) : 0
  const prog = profile?.progress

  return (
    <div className="min-h-0 flex-1">
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-3 py-4 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="border border-cinema-line px-2 py-1 text-xs text-cinema-gold"
          >
            ← Voltar
          </button>
          <h1 className="font-display text-2xl text-white sm:text-3xl">
            PERFIL
          </h1>
          <span className="w-14" />
        </div>

        {loading ? (
          <p className="text-center text-cinema-muted">Carregando…</p>
        ) : loadError ? (
          <p className="text-center text-cinema-red">{loadError}</p>
        ) : profile ? (
          <>
            <div className="panel-frame flex flex-col items-center gap-3 p-5 text-center">
              {isOwn ? (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => {
                      onFile(e.target.files?.[0] || null)
                      e.target.value = ''
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileRef.current?.click()}
                    className="group relative h-28 w-28 shrink-0 rounded-full border-2 border-cinema-gold disabled:opacity-50"
                    title="Trocar foto"
                    aria-label="Trocar foto do perfil"
                  >
                    <img
                      src={avatar}
                      alt=""
                      className="h-full w-full rounded-full object-cover transition group-hover:brightness-75"
                    />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-black/0 transition group-hover:bg-black/35">
                      <span className="flex flex-col items-center gap-0.5 text-cinema-gold opacity-0 transition group-hover:opacity-100">
                        <CameraIcon />
                        <span className="text-[0.6875rem] font-bold tracking-wide uppercase">
                          {busy ? '…' : 'Trocar'}
                        </span>
                      </span>
                    </span>
                    <span className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1a0a12] bg-cinema-gold text-[#1a0a12] shadow-md">
                      <CameraIcon className="h-3.5 w-3.5" />
                    </span>
                  </button>
                </>
              ) : (
                <img
                  src={avatar}
                  alt=""
                  className="h-28 w-28 rounded-full border-2 border-cinema-gold object-cover"
                />
              )}
              {error && !editing ? (
                <p className="text-sm text-cinema-red">{error}</p>
              ) : null}
              {info && !editing ? (
                <p className="text-sm text-cinema-cyan">{info}</p>
              ) : null}
              {editing ? (
                <form
                  onSubmit={save}
                  className="flex w-full flex-col gap-3 text-left"
                >
                  <p className="text-center text-[0.8125rem] text-cinema-muted">
                    Clique na foto acima pra trocar · máx. ~200KB
                  </p>
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="font-bold text-cinema-muted uppercase">
                      Username
                    </span>
                    <input
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="guess-input !min-h-0 py-2"
                      maxLength={32}
                      required
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs">
                    <span className="font-bold text-cinema-muted uppercase">
                      Bio
                    </span>
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={3}
                      maxLength={500}
                      className="guess-input !min-h-0 resize-y py-2 text-sm"
                      placeholder="Uma linha sobre você…"
                    />
                  </label>
                  {error ? (
                    <p className="text-sm text-cinema-red">{error}</p>
                  ) : null}
                  {info ? (
                    <p className="text-sm text-cinema-cyan">{info}</p>
                  ) : null}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false)
                        setEditUsername(profile.username)
                        setBio(profile.bio || '')
                        setAvatarUrl(profile.avatarUrl || '')
                        setError(null)
                        setInfo(null)
                      }}
                      className="mode-btn mode-btn-inline flex-1 border-cinema-line px-3 py-2 text-sm text-cinema-muted"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="mode-btn mode-btn-primary mode-btn-inline flex-1 px-3 py-2 font-display text-xl disabled:opacity-40"
                    >
                      SALVAR
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <p className="font-display text-3xl text-cinema-gold">
                      @{profile.username}
                    </p>
                    {profile.displayName &&
                    profile.displayName !== profile.username ? (
                      <p className="text-sm text-cinema-muted">
                        {profile.displayName}
                      </p>
                    ) : null}
                  </div>
                  {profile.bio ? (
                    <p className="max-w-sm text-sm leading-relaxed text-white/80">
                      {profile.bio}
                    </p>
                  ) : (
                    <p className="text-xs text-cinema-muted italic">
                      Sem bio ainda
                    </p>
                  )}
                  {prog ? (
                    <p className="text-[0.8125rem] text-cinema-muted">
                      Clássico +{prog.daily?.totalScore ?? 0}
                      <span className="mx-1.5 opacity-40">·</span>
                      Poster +{prog.cast?.totalScore ?? 0}
                      <span className="mx-1.5 opacity-40">·</span>
                      Maratona +{prog.classic?.totalScore ?? 0}
                    </p>
                  ) : null}
                  {isOwn ? (
                    <button
                      type="button"
                      onClick={() => setEditing(true)}
                      className="mode-btn mode-btn-inline mt-1 border-cinema-gold px-4 py-2 text-sm text-cinema-gold"
                    >
                      Editar perfil
                    </button>
                  ) : null}
                </>
              )}
            </div>

            <section className="panel-frame px-4 py-3">
              <div className="mb-2 flex items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl text-cinema-gold">
                    Óscares
                  </h2>
                  <p className="text-[0.8125rem] text-cinema-muted">
                    {unlockedCount}/{total || '—'}
                    <span className="mx-1.5 opacity-40">·</span>
                    {platinumPct}% da platina
                  </p>
                </div>
                {onOpenOscars ? (
                  <button
                    type="button"
                    onClick={onOpenOscars}
                    className="border border-cinema-gold/70 px-2.5 py-1 text-[0.75rem] font-bold tracking-[0.14em] text-cinema-gold uppercase"
                  >
                    Ver todos
                  </button>
                ) : null}
              </div>

              {total > 0 ? (
                <div className="mb-3 h-1.5 overflow-hidden bg-black/50">
                  <div
                    className="h-full bg-gradient-to-r from-cinema-red to-cinema-gold"
                    style={{ width: `${platinumPct}%` }}
                  />
                </div>
              ) : null}

              {unlockedCount === 0 ? (
                <p className="text-center text-[0.875rem] text-cinema-muted italic">
                  Nenhum óscar ainda
                  {isOwn ? ' · jogue pra encher a estante' : ''}
                </p>
              ) : (
                <div className="oscar-shelf" role="list">
                  {unlocked.map((a) => {
                    const diff = difficultyForAchievement(a)
                    const icon = cinemaIconForAchievement(a)
                    const art = icon.startsWith('oscar') || icon === 'fries'
                    return (
                      <div
                        key={a.id}
                        className="oscar-shelf-item"
                        role="listitem"
                        title={`${a.title} — ${a.desc}${
                          a.communityPct != null
                            ? ` · ${formatRarity(a.communityPct)} da comunidade`
                            : ''
                        }`}
                      >
                        <div
                          className={`oscar-shelf-medal ${
                            diff === 'legendary'
                              ? 'oscar-shelf-medal-super'
                              : diff === 'hard'
                                ? 'oscar-shelf-medal-special'
                                : diff === 'medium'
                                  ? 'oscar-shelf-medal-medium'
                                  : ''
                          } ${art ? 'oscar-shelf-medal-art' : ''}`}
                        >
                          <CinemaIcon
                            name={icon}
                            className={art ? 'h-7 w-7' : 'h-5 w-5'}
                          />
                        </div>
                        <p className="line-clamp-2 text-[0.6875rem] leading-tight font-bold tracking-wide text-white uppercase">
                          {a.title}
                        </p>
                        {diff !== 'easy' ? (
                          <p className="text-[0.625rem] font-bold tracking-[0.12em] text-cinema-gold uppercase">
                            {DIFFICULTY_LABEL[diff]}
                          </p>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  )
}
