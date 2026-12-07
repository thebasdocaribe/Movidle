export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-auto px-4 pt-10 pb-8 text-center">
      <p className="font-display text-xl text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-2xl">
        Ajude o CineBlitz
      </p>
      <p className="mt-1 text-xs text-cinema-muted drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
        Em breve: código de apoiador sem anúncios e modos extras
      </p>
      <a
        href="https://apoia.se/gordurosos"
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-block text-sm font-bold text-cinema-gold underline-offset-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] hover:underline"
      >
        Apoiar (Apoia.se) →
      </a>
      <nav className="mt-5 flex flex-wrap items-center justify-center gap-3 text-[0.8125rem] text-cinema-muted drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] sm:gap-4">
        <a href="/como-jogar/" className="hover:text-white">
          Como jogar
        </a>
        <span className="opacity-40">·</span>
        <a href="/sobre/" className="hover:text-white">
          Sobre
        </a>
        <span className="opacity-40">·</span>
        <a href="/privacidade/" className="hover:text-white">
          Privacidade
        </a>
        <span className="opacity-40">·</span>
        <span>CineBlitz © {new Date().getFullYear()}</span>
      </nav>
    </footer>
  )
}
