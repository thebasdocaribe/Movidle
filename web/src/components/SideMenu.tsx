type SideMenuProps = {
  open: boolean
  onClose: () => void
  onHome: () => void
  onAbout: () => void
  onBug: () => void
  onAuth?: () => void
  onProfile?: () => void
  onBrowseProfiles?: () => void
  onOscars?: () => void
  onAdmin?: () => void
  isAdmin?: boolean
  loggedIn: boolean
  onLogout?: () => void
}

export function SideMenu({
  open,
  onClose,
  onHome,
  onAbout,
  onBug,
  onAuth,
  onProfile,
  onBrowseProfiles,
  onOscars,
  onAdmin,
  isAdmin,
  loggedIn,
  onLogout,
}: SideMenuProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[70] flex">
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        aria-label="Fechar menu"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-[min(100%,20rem)] flex-col border-r border-cinema-line bg-[#140b18] shadow-2xl">
        <div className="flex items-center justify-between border-b border-cinema-line px-4 py-3">
          <p className="text-[0.8125rem] font-bold tracking-[0.3em] text-cinema-muted uppercase">
            Menu
          </p>
          <button
            type="button"
            onClick={onClose}
            className="text-xl text-cinema-muted hover:text-white"
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3">
          {loggedIn ? (
            <MenuRow
              label="Meu perfil"
              onClick={() => {
                onClose()
                onProfile?.()
              }}
            />
          ) : (
            <MenuRow
              label="Entrar"
              onClick={() => {
                onClose()
                onAuth?.()
              }}
            />
          )}
          <MenuRow
            label="Início"
            active
            onClick={() => {
              onHome()
              onClose()
            }}
          />

          <div className="my-2 border-t border-cinema-line" />

          <MenuRow
            label="Ver perfis"
            onClick={() => {
              onClose()
              onBrowseProfiles?.()
            }}
          />
          <MenuRow label="Sons" badge="em breve" disabled />
          <MenuRow
            label="Óscares"
            onClick={() => {
              onClose()
              onOscars?.()
            }}
          />
          <MenuRow
            label="Apoiar (Apoia.se)"
            onClick={() => {
              onClose()
              window.open('https://apoia.se/gordurosos', '_blank', 'noopener,noreferrer')
            }}
          />
          <MenuRow label="Código apoiador" badge="em breve" disabled />
          {isAdmin ? (
            <MenuRow
              label="Dashboard admin"
              onClick={() => {
                onClose()
                onAdmin?.()
              }}
            />
          ) : null}

          <div className="my-2 border-t border-cinema-line" />

          <MenuRow
            label="Relatório de erro"
            onClick={() => {
              onClose()
              onBug()
            }}
          />
          <MenuRow
            label="Sobre"
            onClick={() => {
              onClose()
              onAbout()
            }}
          />

          {loggedIn && onLogout ? (
            <>
              <div className="my-2 border-t border-cinema-line" />
              <MenuRow
                label="Sair"
                onClick={() => {
                  onClose()
                  onLogout()
                }}
              />
            </>
          ) : null}
        </nav>
      </aside>
    </div>
  )
}

function MenuRow({
  label,
  onClick,
  active,
  disabled,
  badge,
}: {
  label: string
  onClick?: () => void
  active?: boolean
  disabled?: boolean
  badge?: string
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-sm font-semibold transition ${
        active
          ? 'bg-[#2a1520] text-white'
          : disabled
            ? 'text-cinema-muted/50'
            : 'text-white/90 hover:bg-[#2a1520]'
      }`}
    >
      <span>{label}</span>
      {badge ? (
        <span className="text-[0.6875rem] font-bold tracking-wide text-cinema-gold uppercase">
          {badge}
        </span>
      ) : null}
    </button>
  )
}
