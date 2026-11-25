/**
 * Quem Sou eu — gêneros, subgêneros e estúdios (v4).
 * Fonte: Manual de Gêneros Cinematográficos (Luis Nogueira) + curadoria CineBlitz.
 *
 * v4:
 * - Mistério, Romance, Guerra e Aventura viram gêneros principais; noir vira subgênero.
 * - Crime é só secundário, mas tem subgêneros próprios.
 * - Subgênero pertence a 1+ famílias (`families`): qualquer SIM num gênero da
 *   família (principal OU secundário) libera aquele subgênero no jogo.
 * - Documentário e Infantil/família continuam como ids de gênero (curadoria),
 *   mas são formato/público: perguntados em Identidade e sem bônus de gênero.
 */

/** Perguntas extras por descoberta (SIM em gênero / subgênero do filme). */
export const GENRE_ASK_BONUS = 3
export const SUBGENRE_ASK_BONUS = 2
/** Teto de perguntas extras por partida (20 base + no máx. 10). */
export const ASK_BONUS_CAP = 10

/** Gêneros principais (1 obrigatório por filme; também podem ser secundários). */
export const MAIN_GENRES = [
  { id: 'action', label: 'Ação' },
  { id: 'adventure', label: 'Aventura' },
  { id: 'comedy', label: 'Comédia' },
  { id: 'drama', label: 'Drama' },
  { id: 'fantasy', label: 'Fantasia' },
  { id: 'scifi', label: 'Ficção científica' },
  { id: 'war', label: 'Guerra' },
  { id: 'mystery', label: 'Mistério' },
  { id: 'musical', label: 'Musical' },
  { id: 'romance', label: 'Romance' },
  { id: 'thriller', label: 'Suspense / Thriller' },
  { id: 'horror', label: 'Terror' },
  { id: 'western', label: 'Faroeste' },
]

/** Só secundários (nunca principal). Crime tem subgêneros. */
export const SECONDARY_ONLY_GENRES = [
  { id: 'crime', label: 'Crime' },
  { id: 'documentary', label: 'Documentário' },
  { id: 'kids', label: 'Infantil / família' },
]

/** Formato/público: contam como gênero na curadoria, mas não no placar de gêneros. */
export const AUDIENCE_GENRE_IDS = new Set(['documentary', 'kids'])

const MAIN_IDS = new Set(MAIN_GENRES.map((g) => g.id))
const SECONDARY_ONLY_IDS = new Set(SECONDARY_ONLY_GENRES.map((g) => g.id))

/** Ordem das famílias que têm subgêneros (categorias `subgenre_<família>`). */
export const SUBGENRE_FAMILIES = [
  ...MAIN_GENRES.map((g) => g.id),
  'crime',
]

/**
 * Lista canônica de subgêneros. `families[0]` é a família "casa"
 * (categoria onde a pergunta é guardada no banco).
 * @type {{ id: string, label: string, families: string[] }[]}
 */
export const SUBGENRES = [
  // —— Ação ——
  { id: 'action_martial_arts', label: 'Artes marciais', families: ['action'] },
  { id: 'action_police', label: 'Policial', families: ['action', 'crime'] },
  { id: 'action_spy', label: 'Espionagem', families: ['action', 'thriller'] },
  { id: 'action_military', label: 'Militar / missão', families: ['action'] },
  { id: 'action_revenge', label: 'Vingança', families: ['action'] },
  { id: 'action_superhero', label: 'Super-herói', families: ['action', 'fantasy', 'scifi'] },
  { id: 'action_chase', label: 'Perseguição e carros', families: ['action'] },
  { id: 'action_disaster', label: 'Filme-catástrofe', families: ['action', 'scifi'] },
  { id: 'action_survival', label: 'Sobrevivência', families: ['action', 'adventure', 'thriller'] },

  // —— Aventura ——
  { id: 'adventure_treasure', label: 'Caça ao tesouro / arqueologia', families: ['adventure'] },
  { id: 'adventure_pirates', label: 'Piratas e alto-mar', families: ['adventure'] },
  { id: 'adventure_expedition', label: 'Expedição / mundo perdido', families: ['adventure'] },
  { id: 'adventure_youth', label: 'Aventura juvenil', families: ['adventure'] },

  // —— Comédia ——
  { id: 'comedy_slapstick', label: 'Pastelão (slapstick)', families: ['comedy'] },
  { id: 'comedy_romantic', label: 'Comédia romântica', families: ['comedy', 'romance'] },
  { id: 'comedy_dark', label: 'Humor negro', families: ['comedy'] },
  { id: 'comedy_satire', label: 'Sátira', families: ['comedy'] },
  { id: 'comedy_parody', label: 'Paródia', families: ['comedy'] },
  { id: 'comedy_absurd', label: 'Comédia absurda', families: ['comedy'] },
  { id: 'comedy_teen', label: 'Comédia adolescente', families: ['comedy'] },
  { id: 'comedy_errors', label: 'Comédia de confusões', families: ['comedy'] },

  // —— Drama ——
  { id: 'drama_biographical', label: 'Biográfico', families: ['drama', 'musical'] },
  { id: 'drama_family', label: 'Drama familiar', families: ['drama'] },
  { id: 'drama_social', label: 'Drama social / político', families: ['drama'] },
  { id: 'drama_courtroom', label: 'Tribunal', families: ['drama', 'thriller', 'crime'] },
  { id: 'drama_coming_of_age', label: 'Amadurecimento', families: ['drama'] },
  { id: 'drama_sports', label: 'Esportivo', families: ['drama'] },
  { id: 'drama_psychological', label: 'Drama psicológico', families: ['drama'] },
  { id: 'drama_historical', label: 'Histórico / de época', families: ['drama'] },

  // —— Fantasia ——
  { id: 'fantasy_epic', label: 'Fantasia épica', families: ['fantasy'] },
  { id: 'fantasy_dark', label: 'Fantasia sombria', families: ['fantasy'] },
  { id: 'fantasy_urban', label: 'Fantasia urbana', families: ['fantasy'] },
  { id: 'fantasy_fairy_tale', label: 'Conto de fadas', families: ['fantasy'] },
  { id: 'fantasy_mythological', label: 'Mitológica', families: ['fantasy'] },
  { id: 'fantasy_portal', label: 'Portal para outro mundo', families: ['fantasy'] },

  // —— Ficção científica ——
  { id: 'scifi_space_opera', label: 'Ópera espacial', families: ['scifi'] },
  { id: 'scifi_cyberpunk', label: 'Cyberpunk', families: ['scifi'] },
  { id: 'scifi_post_apocalyptic', label: 'Pós-apocalíptico', families: ['scifi'] },
  { id: 'scifi_dystopia', label: 'Distopia', families: ['scifi'] },
  { id: 'scifi_time_travel', label: 'Viagem no tempo', families: ['scifi'] },
  { id: 'scifi_alien_invasion', label: 'Invasão alienígena', families: ['scifi'] },
  { id: 'scifi_first_contact', label: 'Primeiro contato', families: ['scifi'] },
  { id: 'scifi_ai_robots', label: 'Robôs e inteligência artificial', families: ['scifi'] },
  { id: 'scifi_biopunk', label: 'Experimentos / biotecnologia', families: ['scifi'] },

  // —— Guerra ——
  { id: 'war_ww2', label: 'Segunda Guerra Mundial', families: ['war'] },
  { id: 'war_ww1', label: 'Primeira Guerra Mundial', families: ['war'] },
  { id: 'war_vietnam', label: 'Guerra do Vietnã', families: ['war'] },
  { id: 'war_modern', label: 'Guerras modernas', families: ['war'] },
  { id: 'war_ancient', label: 'Épico antigo / medieval', families: ['war'] },

  // —— Mistério ——
  { id: 'mystery_whodunit', label: 'Quem matou?', families: ['mystery'] },
  { id: 'mystery_detective', label: 'Detetive', families: ['mystery'] },
  { id: 'mystery_noir', label: 'Noir', families: ['mystery', 'crime'] },
  { id: 'mystery_puzzle', label: 'Quebra-cabeça psicológico', families: ['mystery'] },
  { id: 'mystery_missing', label: 'Desaparecimento', families: ['mystery'] },
  { id: 'mystery_supernatural', label: 'Mistério sobrenatural', families: ['mystery'] },

  // —— Musical ——
  { id: 'musical_backstage', label: 'Bastidores do show', families: ['musical'] },
  { id: 'musical_jukebox', label: 'Jukebox musical', families: ['musical'] },
  { id: 'musical_rock', label: 'Rock / ópera rock', families: ['musical'] },
  { id: 'musical_dance', label: 'Filme de dança', families: ['musical'] },

  // —— Romance ——
  { id: 'romance_period', label: 'Romance de época', families: ['romance'] },
  { id: 'romance_tragic', label: 'Romance trágico / melodrama', families: ['romance'] },
  { id: 'romance_teen', label: 'Romance adolescente', families: ['romance'] },
  { id: 'romance_fantasy', label: 'Romance fantástico / sobrenatural', families: ['romance'] },
  { id: 'romance_lgbt', label: 'Romance LGBTQIA+', families: ['romance'] },

  // —— Suspense / Thriller ——
  { id: 'thriller_psychological', label: 'Suspense psicológico', families: ['thriller'] },
  { id: 'thriller_political', label: 'Conspiração / político', families: ['thriller'] },
  { id: 'thriller_erotic', label: 'Suspense erótico', families: ['thriller'] },
  { id: 'thriller_tech', label: 'Suspense tecnológico', families: ['thriller'] },
  { id: 'thriller_serial_killer', label: 'Serial killer', families: ['thriller'] },
  { id: 'thriller_kidnapping', label: 'Sequestro / invasão de casa', families: ['thriller'] },

  // —— Terror ——
  { id: 'horror_slasher', label: 'Slasher', families: ['horror'] },
  { id: 'horror_supernatural', label: 'Sobrenatural / possessão', families: ['horror'] },
  { id: 'horror_psychological', label: 'Terror psicológico', families: ['horror'] },
  { id: 'horror_body', label: 'Body horror', families: ['horror'] },
  { id: 'horror_zombie', label: 'Zumbis', families: ['horror'] },
  { id: 'horror_found_footage', label: 'Found footage', families: ['horror'] },
  { id: 'horror_haunted', label: 'Casa mal-assombrada', families: ['horror'] },
  { id: 'horror_creature', label: 'Criatura / monstro', families: ['horror'] },
  { id: 'horror_folk', label: 'Folk horror', families: ['horror'] },
  { id: 'horror_comedy', label: 'Terror-comédia', families: ['horror', 'comedy'] },

  // —— Faroeste ——
  { id: 'western_classic', label: 'Western clássico', families: ['western'] },
  { id: 'western_spaghetti', label: 'Spaghetti western', families: ['western'] },
  { id: 'western_revisionist', label: 'Western revisionista / crepuscular', families: ['western'] },
  { id: 'western_contemporary', label: 'Western contemporâneo', families: ['western'] },
  { id: 'western_outlaw', label: 'Fora da lei', families: ['western'] },
  { id: 'western_horror', label: 'Weird western', families: ['western'] },

  // —— Crime (secundário) ——
  { id: 'crime_mafia', label: 'Máfia / gângster', families: ['crime'] },
  { id: 'crime_heist', label: 'Assalto', families: ['crime'] },
  { id: 'crime_con', label: 'Golpe / trapaça', families: ['crime'] },
  { id: 'crime_prison', label: 'Prisão', families: ['crime'] },
  { id: 'crime_drugs', label: 'Tráfico / cartel', families: ['crime'] },
]

/**
 * Subgêneros v3 removidos/fundidos → destino v4.
 * `to: null` = descartado. `addGenre` = gênero secundário que passa a cobrir o conceito.
 */
export const LEGACY_SUBGENRE_MAP = {
  action_kung_fu: { to: 'action_martial_arts' },
  action_gun_fu: { to: 'action_martial_arts' },
  thriller_police: { to: 'action_police', addGenre: 'crime' },
  noir_police: { to: 'action_police', addGenre: 'crime' },
  thriller_spy: { to: 'action_spy' },
  noir_spy: { to: 'action_spy' },
  fantasy_superhero: { to: 'action_superhero' },
  thriller_survival: { to: 'action_survival' },
  thriller_action: { to: null, addGenre: 'action' },
  thriller_supernatural: { to: null },
  thriller_medical: { to: null },
  thriller_mystery: { to: null, addGenre: 'mystery' },
  thriller_conspiracy: { to: 'thriller_political' },
  thriller_legal: { to: 'drama_courtroom' },
  comedy_screwball: { to: 'comedy_errors' },
  comedy_manners: { to: null },
  comedy_improv: { to: null },
  comedy_observational: { to: null },
  drama_political: { to: 'drama_social' },
  drama_period: { to: 'drama_historical' },
  drama_melodrama: { to: 'romance_tragic', addGenre: 'romance' },
  drama_romantic: { to: null, addGenre: 'romance' },
  drama_tragedy: { to: null },
  drama_war: { to: null, addGenre: 'war' },
  fantasy_high: { to: 'fantasy_epic' },
  fantasy_sword_sorcery: { to: 'fantasy_epic' },
  fantasy_low: { to: null },
  fantasy_contemporary: { to: 'fantasy_urban' },
  scifi_military: { to: 'scifi_space_opera' },
  scifi_hard: { to: null },
  scifi_soft: { to: null },
  scifi_utopia: { to: null },
  scifi_steampunk: { to: null },
  musical_biographical: { to: 'drama_biographical' },
  musical_integrated: { to: null },
  musical_revue: { to: null },
  musical_romantic: { to: null, addGenre: 'romance' },
  musical_comedy: { to: null, addGenre: 'comedy' },
  musical_dramatic: { to: null, addGenre: 'drama' },
  musical_animation: { to: null },
  musical_fantasy: { to: null, addGenre: 'fantasy' },
  western_frontier: { to: 'western_classic' },
  western_cavalry: { to: 'western_classic' },
  western_twilight: { to: 'western_revisionist' },
  western_acid: { to: null },
  western_revenge: { to: null },
  western_musical: { to: null, addGenre: 'musical' },
  noir_classic: { to: 'mystery_noir', addGenre: 'crime' },
  noir_neo: { to: 'mystery_noir', addGenre: 'crime' },
  noir_detective: { to: 'mystery_noir', addGenre: 'crime' },
  noir_psychological: { to: 'mystery_noir', addGenre: 'crime' },
  noir_romantic: { to: 'mystery_noir', addGenre: 'crime' },
  noir_rural: { to: 'mystery_noir', addGenre: 'crime' },
  noir_tech: { to: 'scifi_cyberpunk' },
  noir_futuristic: { to: 'scifi_cyberpunk' },
}

/** Gêneros v3 que deixaram de existir como principal. */
const LEGACY_PRIMARY_MAP = {
  noir: { primary: 'mystery', addGenre: 'crime', subgenre: 'mystery_noir' },
}

/** @type {Record<string, { id: string, label: string }[]>} família → subgêneros (com compartilhados) */
export const SUBGENRES_BY_PRIMARY = Object.fromEntries(
  SUBGENRE_FAMILIES.map((fam) => [
    fam,
    SUBGENRES.filter((s) => s.families.includes(fam)).map((s) => ({
      id: s.id,
      label: s.label,
    })),
  ]),
)

export const STUDIO_OPTIONS = [
  // Animação (legado)
  { id: 'disney', label: 'Disney', group: 'animation' },
  { id: 'pixar', label: 'Pixar', group: 'animation' },
  { id: 'dreamworks', label: 'DreamWorks', group: 'animation' },
  { id: 'illumination', label: 'Illumination', group: 'animation' },
  { id: 'sony', label: 'Sony', group: 'both' },
  { id: 'ghibli', label: 'Ghibli', group: 'animation' },
  // Live-action majors
  { id: 'warner', label: 'Warner Bros.', group: 'live_action' },
  { id: 'universal', label: 'Universal', group: 'live_action' },
  { id: 'paramount', label: 'Paramount', group: 'live_action' },
  { id: 'fox', label: '20th Century / Fox', group: 'live_action' },
  { id: 'columbia', label: 'Columbia', group: 'live_action' },
  { id: 'legendary', label: 'Legendary', group: 'live_action' },
  { id: 'a24', label: 'A24', group: 'live_action' },
]

const SUB_BY_ID = new Map(SUBGENRES.map((s) => [s.id, s]))
const MAIN_BY_ID = new Map(MAIN_GENRES.map((g) => [g.id, g]))
const SECONDARY_BY_ID = new Map([
  ...MAIN_GENRES.map((g) => [g.id, g]),
  ...SECONDARY_ONLY_GENRES.map((g) => [g.id, g]),
])

/** Tags legadas → destino no modelo novo. */
const LEGACY_TAG_MAP = {
  psychological_thriller: { subgenre: 'thriller_psychological', preferPrimary: 'thriller' },
  crime: { genre: 'crime' },
  noir: { genre: 'crime', subgenre: 'mystery_noir', preferPrimary: 'mystery' },
  parody: { subgenre: 'comedy_parody', preferPrimary: 'comedy' },
  spaghetti_western: { subgenre: 'western_spaghetti', preferPrimary: 'western' },
  slasher: { subgenre: 'horror_slasher', preferPrimary: 'horror' },
}

export function isMainGenre(id) {
  return MAIN_IDS.has(String(id || '').toLowerCase())
}

export function isSecondaryEligible(id) {
  const k = String(id || '').toLowerCase()
  return MAIN_IDS.has(k) || SECONDARY_ONLY_IDS.has(k)
}

export function isSubgenre(id) {
  return SUB_BY_ID.has(String(id || '').toLowerCase())
}

export function labelForGenre(id) {
  const k = String(id || '').toLowerCase()
  return MAIN_BY_ID.get(k)?.label || SECONDARY_BY_ID.get(k)?.label || k
}

export function labelForSubgenre(id) {
  return SUB_BY_ID.get(String(id || '').toLowerCase())?.label || id
}

/** Famílias (gêneros) que liberam o subgênero. */
export function familiesOfSubgenre(id) {
  return SUB_BY_ID.get(String(id || '').toLowerCase())?.families || []
}

/** Família "casa" do subgênero. */
export function parentOfSubgenre(id) {
  return familiesOfSubgenre(id)[0] || null
}

export function genreQuestionId(genreId) {
  return `tag_${String(genreId || '').toLowerCase()}`
}

export function subgenreQuestionId(subId) {
  return `sub_${String(subId || '').toLowerCase()}`
}

/**
 * Normaliza traits (legado v1 só tags[], v3 com noir/subgêneros antigos)
 * → primaryGenre / subgenres / secondaryGenres no modelo v4.
 * Não apaga tags; só migra ids que mudaram.
 */
export function normalizeGenreTraits(raw = {}) {
  const tags = Array.isArray(raw.tags)
    ? raw.tags.map((t) => String(t).toLowerCase())
    : []

  let rawPrimary = raw.primaryGenre ? String(raw.primaryGenre).toLowerCase() : null
  let subgenres = Array.isArray(raw.subgenres)
    ? raw.subgenres.map((s) => String(s).toLowerCase())
    : []
  let secondaryGenres = Array.isArray(raw.secondaryGenres)
    ? raw.secondaryGenres.map((s) => String(s).toLowerCase())
    : []

  const addSecondary = (g) => {
    if (g && !secondaryGenres.includes(g)) secondaryGenres.push(g)
  }
  const addSub = (s) => {
    if (s && !subgenres.includes(s)) subgenres.push(s)
  }

  // Principal legado (noir) → novo principal
  const legacyPrimary = rawPrimary ? LEGACY_PRIMARY_MAP[rawPrimary] : null
  if (legacyPrimary) {
    rawPrimary = legacyPrimary.primary
    addSecondary(legacyPrimary.addGenre)
    addSub(legacyPrimary.subgenre)
  }
  // Secundário legado (noir)
  if (secondaryGenres.includes('noir')) {
    secondaryGenres = secondaryGenres.filter((g) => g !== 'noir')
    addSecondary('crime')
    addSub('mystery_noir')
  }

  let primaryGenre = rawPrimary && isMainGenre(rawPrimary) ? rawPrimary : null

  // Subgêneros v3 → v4
  const migrated = []
  for (const s of subgenres) {
    const legacy = LEGACY_SUBGENRE_MAP[s]
    if (legacy) {
      addSecondary(legacy.addGenre)
      if (legacy.to && !migrated.includes(legacy.to)) migrated.push(legacy.to)
    } else if (isSubgenre(s) && !migrated.includes(s)) {
      migrated.push(s)
    }
  }
  subgenres = migrated

  if (!primaryGenre && tags.length) {
    const mainsInTags = tags.filter((t) => isMainGenre(t))
    if (mainsInTags.length) {
      primaryGenre = mainsInTags[0]
    } else {
      for (const t of tags) {
        const legacy = LEGACY_TAG_MAP[t]
        if (legacy?.preferPrimary) {
          primaryGenre = legacy.preferPrimary
          break
        }
      }
    }
  }

  // Tags legadas → subgêneros / secundários
  for (const t of tags) {
    const legacy = LEGACY_TAG_MAP[t]
    if (!legacy) continue
    if (legacy.genre) addSecondary(legacy.genre)
    if (legacy.subgenre) addSub(legacy.subgenre)
  }

  // Tags de gênero extras → secundários
  for (const t of tags) {
    if (!isSecondaryEligible(t)) continue
    if (t === primaryGenre) continue
    addSecondary(t)
  }

  secondaryGenres = secondaryGenres.filter(
    (s) => s !== primaryGenre && isSecondaryEligible(s),
  )

  // Sincroniza tags derivadas (compat nichos/admin antigo)
  const derivedTags = new Set(tags)
  derivedTags.delete('noir')
  if (primaryGenre) derivedTags.add(primaryGenre)
  for (const s of secondaryGenres) derivedTags.add(s)
  // aliases legados úteis pros `when()` de nicho
  if (subgenres.includes('thriller_psychological')) {
    derivedTags.add('psychological_thriller')
  }
  if (subgenres.includes('western_spaghetti')) {
    derivedTags.add('spaghetti_western')
  }
  if (subgenres.includes('horror_slasher')) derivedTags.add('slasher')
  if (subgenres.includes('comedy_parody')) derivedTags.add('parody')

  return {
    primaryGenre,
    subgenres,
    secondaryGenres,
    tags: [...derivedTags],
  }
}

export function allGenreIdsOnFilm(traits) {
  const out = []
  if (traits.primaryGenre) out.push(traits.primaryGenre)
  for (const s of traits.secondaryGenres || []) {
    if (!out.includes(s)) out.push(s)
  }
  return out
}

/** Gêneros que contam no placar "gêneros x/y" (sem formato/público). */
export function scoredGenreIdsOnFilm(traits) {
  return allGenreIdsOnFilm(traits).filter((g) => !AUDIENCE_GENRE_IDS.has(g))
}

/** Subgêneros do filme alcançáveis por algum gênero confirmado do filme. */
export function reachableSubgenresOnFilm(traits) {
  const genres = new Set(allGenreIdsOnFilm(traits))
  return (traits.subgenres || []).filter((s) =>
    familiesOfSubgenre(s).some((f) => genres.has(f)),
  )
}

export function genreRoleForId(traits, genreId) {
  const id = String(genreId || '').toLowerCase()
  if (traits.primaryGenre === id) return 'primary'
  if ((traits.secondaryGenres || []).includes(id)) return 'secondary'
  return null
}

/** Meta pro admin / API. */
export function publicGenreMeta() {
  return {
    mainGenres: MAIN_GENRES,
    secondaryOnlyGenres: SECONDARY_ONLY_GENRES,
    secondaryGenreOptions: [...MAIN_GENRES, ...SECONDARY_ONLY_GENRES],
    subgenresByPrimary: SUBGENRES_BY_PRIMARY,
    subgenres: SUBGENRES,
    studios: STUDIO_OPTIONS,
    /** compat: lista plana antiga */
    tags: [
      ...MAIN_GENRES,
      ...SECONDARY_ONLY_GENRES,
      { id: 'parody', label: 'Paródia (legado)' },
      { id: 'psychological_thriller', label: 'Thriller psicológico (legado)' },
      { id: 'spaghetti_western', label: 'Spaghetti western (legado)' },
      { id: 'slasher', label: 'Slasher (legado)' },
    ],
  }
}
