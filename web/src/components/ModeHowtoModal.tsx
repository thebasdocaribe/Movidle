import {
  MODE_HOWTO,
  type ModeHowtoKey,
  type ModeHowtoStep,
} from '../lib/modeHowto'

type ModeHowtoModalProps = {
  mode: ModeHowtoKey
  onClose: () => void
  onDismissForever: () => void
}

const TONE_CLASS: Record<NonNullable<ModeHowtoStep['tone']>, string> = {
  ok: 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200',
  mid: 'border-amber-400/50 bg-amber-950/35 text-amber-100',
  bad: 'border-cinema-line bg-black/50 text-cinema-muted',
  info: 'border-cinema-cyan/40 bg-cyan-950/30 text-cinema-cyan',
}

export function ModeHowtoModal({
  mode,
  onClose,
  onDismissForever,
}: ModeHowtoModalProps) {
  const content = MODE_HOWTO[mode]

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-labelledby="howto-title"
        aria-modal="true"
        className="panel-frame relative flex max-h-[min(88vh,40rem)] w-full max-w-md flex-col border-cinema-gold/45 bg-[#120a12]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center border border-cinema-red bg-cinema-red text-white"
          aria-label="Fechar"
        >
          ×
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-3">
          <h2
            id="howto-title"
            className="font-display pr-10 text-3xl text-cinema-gold"
          >
            {content.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white">
            {content.lead}
          </p>

          <ul className="mt-5 space-y-3">
            {content.steps.map((step) => (
              <li
                key={step.title}
                className={`border px-3 py-2.5 ${TONE_CLASS[step.tone || 'info']}`}
              >
                <p className="text-[11px] font-bold tracking-widest uppercase">
                  {step.title}
                </p>
                <p className="mt-1 text-sm leading-snug text-white/90">
                  {step.body}
                </p>
              </li>
            ))}
          </ul>

          {content.tip ? (
            <p className="mt-4 text-xs leading-relaxed text-cinema-muted">
              {content.tip}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 border-t border-cinema-line/60 px-5 py-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onDismissForever}
            className="border border-cinema-line px-3 py-2 text-[11px] font-bold tracking-wide text-cinema-muted uppercase hover:border-cinema-gold hover:text-cinema-gold"
          >
            Não mostrar de novo
          </button>
          <button
            type="button"
            onClick={onClose}
            className="mode-btn mode-btn-primary mode-btn-inline px-5 py-2 font-display text-xl tracking-widest"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  )
}

/** Botão ? do header dos modos. */
export function ModeHowtoHelpButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 w-8 shrink-0 items-center justify-center border border-cinema-line bg-black/40 text-sm font-bold text-cinema-gold hover:border-cinema-gold hover:text-white"
      title="Como jogar"
      aria-label="Como jogar"
    >
      ?
    </button>
  )
}
