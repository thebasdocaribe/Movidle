export type ModeHowtoKey =
  | 'classic'
  | 'cast'
  | 'character'
  | 'keywords'
  | 'whoami'

export type ModeHowtoStep = {
  title: string
  body: string
  tone?: 'ok' | 'mid' | 'bad' | 'info'
}

export type ModeHowtoContent = {
  title: string
  lead: string
  steps: ModeHowtoStep[]
  tip?: string
}

const STORAGE_KEY = 'cineblitz:howto:v1'

type Store = Partial<Record<ModeHowtoKey, true>>

function readStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Store
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeStore(store: Store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    /* ignore quota / private mode */
  }
}

export function isHowtoDismissed(mode: ModeHowtoKey): boolean {
  return Boolean(readStore()[mode])
}

export function dismissHowto(mode: ModeHowtoKey) {
  const next = { ...readStore(), [mode]: true as const }
  writeStore(next)
}

export function shouldShowHowto(mode: ModeHowtoKey): boolean {
  return !isHowtoDismissed(mode)
}

/** Endless e diário compartilham o mesmo tutorial. */
export function resolveHowtoKey(
  screenOrMode:
    | ModeHowtoKey
    | 'classic'
    | 'daily'
    | 'cast'
    | 'cast-endless'
    | 'character'
    | 'whoami'
    | 'whoami-endless'
    | 'keywords',
): ModeHowtoKey {
  const m = String(screenOrMode || '')
  if (m === 'daily' || m === 'classic') return 'classic'
  if (m === 'cast' || m === 'cast-endless') return 'cast'
  if (m === 'character') return 'character'
  if (m === 'keywords') return 'keywords'
  if (m === 'whoami' || m === 'whoami-endless') return 'whoami'
  return 'classic'
}

export const MODE_HOWTO: Record<ModeHowtoKey, ModeHowtoContent> = {
  classic: {
    title: 'Como jogar · Clássico',
    lead: 'Adivinhe o filme pelo clipe. Quanto menos takes, mais pontos.',
    steps: [
      {
        title: 'Clipe curto',
        body: 'No Play as cortinas abrem e roda um pedaço bem curto do filme.',
        tone: 'info',
      },
      {
        title: 'Errou? Alonga',
        body: 'Cada erro (ou pular) libera o próximo take — o clipe fica mais longo.',
        tone: 'mid',
      },
      {
        title: 'Até 6 tentativas',
        body: 'Chute o título a qualquer momento. Sem ideia? Confirme vazio pra pular o take.',
        tone: 'ok',
      },
    ],
    tip: 'Diário: 1 filme por dia (BRT). Arquivo e ilimitado não somam no rank do dia.',
  },
  cast: {
    title: 'Como jogar · Poster',
    lead: 'Adivinhe o filme pelas dicas de elenco — o pôster vai ficando nítido.',
    steps: [
      {
        title: 'Dicas de elenco',
        body: 'A cada rodada aparece um nome (e foto, quando tiver) do elenco.',
        tone: 'info',
      },
      {
        title: 'Pôster embaçado',
        body: 'O poster começa pixelado e vai clareando conforme as dicas avançam.',
        tone: 'mid',
      },
      {
        title: 'Chute ou pule',
        body: 'Digite o título ou confirme vazio pra ir pra próxima dica (sem voltar).',
        tone: 'ok',
      },
    ],
    tip: 'Franquia parecida conta como quase — mas ainda gasta a dica.',
  },
  character: {
    title: 'Como jogar · Personagem',
    lead: 'Adivinhe o personagem pelo recorte da imagem.',
    steps: [
      {
        title: 'Recorte fechado',
        body: 'Você começa vendo só um pedaço bem apertado da foto.',
        tone: 'info',
      },
      {
        title: 'Abre a cada erro',
        body: 'Errou ou pulou? O zoom abre um pouco e revela mais do personagem.',
        tone: 'mid',
      },
      {
        title: 'Chute o nome',
        body: 'Vale o nome do personagem (não o filme). Use o autocomplete quando aparecer.',
        tone: 'ok',
      },
    ],
  },
  keywords: {
    title: 'Como jogar · Palavra-chave',
    lead: 'As palavras na lousa têm a ver com o filme. Acerte o título.',
    steps: [
      {
        title: '4 palavras de cara',
        body: 'Você começa com quatro pistas textuais ligadas ao filme.',
        tone: 'info',
      },
      {
        title: '+3 por erro',
        body: 'Cada chute errado (ou pular) libera mais palavras na lousa.',
        tone: 'mid',
      },
      {
        title: 'Pôster na 6ª',
        body: 'Na última tentativa o pôster aparece pra ajudar. Sem acerto = fim da rodada.',
        tone: 'ok',
      },
    ],
  },
  whoami: {
    title: 'Como jogar · Quem sou eu',
    lead: 'Investigue o filme misterioso com perguntas — depois chute o título.',
    steps: [
      {
        title: 'Orçamento de perguntas',
        body: 'Você tem um limite de perguntas (e poucos chutes). Escolha com cuidado.',
        tone: 'info',
      },
      {
        title: 'Categorias',
        body: 'Abra uma categoria (gênero, época, história…) e faça uma pergunta de cada vez.',
        tone: 'mid',
      },
      {
        title: 'SIM libera mais',
        body: 'Acertar o gênero principal libera subgêneros e aprofundamentos. Depois chute o filme.',
        tone: 'ok',
      },
    ],
    tip: 'Respostas: SIM, NÃO, PARCIALMENTE ou NÃO SEI (quando o dado não foi curado).',
  },
}
