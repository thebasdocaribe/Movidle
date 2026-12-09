/**
 * Aviso grande de "mesma franquia": o chute errou o filme, mas está no
 * caminho certo. Remonta (key) a cada chute pra animação tocar de novo.
 */
export function FranchiseAlert({
  guess,
  className = '',
}: {
  guess: string
  className?: string
}) {
  return (
    <div
      key={guess}
      role="status"
      className={`franchise-alert border-2 border-cinema-gold bg-cinema-gold/15 px-4 py-3 text-center ${className}`}
    >
      <p className="font-display text-xl leading-none tracking-wide text-cinema-gold uppercase sm:text-2xl">
        ◆ Franquia certa! ◆
      </p>
      <p className="mt-1.5 text-sm text-white">
        “{guess}” é da franquia certa — só não é esse filme.
      </p>
    </div>
  )
}
