/**
 * Quem Sou eu — gêneros principais, subgêneros e estúdios (v3).
 * Fonte: Manual de Gêneros Cinematográficos (Luis Nogueira) + curadoria CineBlitz.
 */

export const GENRE_ASK_BONUS = 5

/** Gêneros principais (1 obrigatório por filme). */
export const MAIN_GENRES = [
  { id: 'action', label: 'Ação' },
  { id: 'comedy', label: 'Comédia' },
  { id: 'drama', label: 'Drama' },
  { id: 'fantasy', label: 'Fantasia' },
  { id: 'scifi', label: 'Ficção científica' },
  { id: 'musical', label: 'Musical' },
  { id: 'horror', label: 'Terror' },
  { id: 'thriller', label: 'Thriller' },
  { id: 'western', label: 'Faroeste' },
  { id: 'noir', label: 'Film noir' },
]

/** Podem ser secundários (e às vezes único papel), sem subgênero próprio na v1. */
export const SECONDARY_ONLY_GENRES = [
  { id: 'adventure', label: 'Aventura' },
  { id: 'romance', label: 'Romance' },
  { id: 'war', label: 'Guerra' },
  { id: 'documentary', label: 'Documentário' },
  { id: 'kids', label: 'Infantil / família' },
]

const MAIN_IDS = new Set(MAIN_GENRES.map((g) => g.id))
const SECONDARY_ONLY_IDS = new Set(SECONDARY_ONLY_GENRES.map((g) => g.id))

/** @type {Record<string, { id: string, label: string }[]>} */
export const SUBGENRES_BY_PRIMARY = {
  action: [
    { id: 'action_martial_arts', label: 'Artes marciais' },
    { id: 'action_kung_fu', label: 'Kung Fu' },
    { id: 'action_gun_fu', label: 'Gun Fu' },
    { id: 'action_police', label: 'Ação policial' },
    { id: 'action_military', label: 'Ação militar' },
    { id: 'action_spy', label: 'Ação de espionagem' },
    { id: 'action_revenge', label: 'Filme de vingança' },
    { id: 'action_survival', label: 'Ação de sobrevivência' },
    { id: 'action_superhero', label: 'Ação de super-heróis' },
    { id: 'action_chase', label: 'Ação de perseguição' },
  ],
  comedy: [
    { id: 'comedy_slapstick', label: 'Comédia física (Slapstick)' },
    { id: 'comedy_romantic', label: 'Comédia romântica' },
    { id: 'comedy_manners', label: 'Comédia de costumes' },
    { id: 'comedy_errors', label: 'Comédia de erros' },
    { id: 'comedy_dark', label: 'Comédia de humor negro' },
    { id: 'comedy_satire', label: 'Comédia satírica' },
    { id: 'comedy_parody', label: 'Paródia' },
    { id: 'comedy_absurd', label: 'Comédia absurda' },
    { id: 'comedy_screwball', label: 'Comédia maluca (Screwball)' },
    { id: 'comedy_teen', label: 'Comédia adolescente' },
    { id: 'comedy_improv', label: 'Comédia de improviso' },
    { id: 'comedy_observational', label: 'Comédia de observação' },
  ],
  drama: [
    { id: 'drama_melodrama', label: 'Melodrama' },
    { id: 'drama_psychological', label: 'Drama psicológico' },
    { id: 'drama_family', label: 'Drama familiar' },
    { id: 'drama_romantic', label: 'Drama romântico' },
    { id: 'drama_historical', label: 'Drama histórico' },
    { id: 'drama_biographical', label: 'Drama biográfico' },
    { id: 'drama_social', label: 'Drama social' },
    { id: 'drama_political', label: 'Drama político' },
    { id: 'drama_courtroom', label: 'Drama judicial' },
    { id: 'drama_coming_of_age', label: 'Drama de amadurecimento' },
    { id: 'drama_tragedy', label: 'Tragédia' },
    { id: 'drama_sports', label: 'Drama esportivo' },
    { id: 'drama_war', label: 'Drama de guerra' },
    { id: 'drama_period', label: 'Drama de época' },
  ],
  fantasy: [
    { id: 'fantasy_high', label: 'Alta fantasia' },
    { id: 'fantasy_low', label: 'Baixa fantasia' },
    { id: 'fantasy_dark', label: 'Fantasia sombria' },
    { id: 'fantasy_urban', label: 'Fantasia urbana' },
    { id: 'fantasy_epic', label: 'Fantasia épica' },
    { id: 'fantasy_sword_sorcery', label: 'Espada e feitiçaria' },
    { id: 'fantasy_fairy_tale', label: 'Fantasia de contos de fadas' },
    { id: 'fantasy_mythological', label: 'Fantasia mitológica' },
    { id: 'fantasy_portal', label: 'Fantasia de portal' },
    { id: 'fantasy_contemporary', label: 'Fantasia contemporânea' },
    { id: 'fantasy_superhero', label: 'Fantasia de super-heróis' },
  ],
  scifi: [
    { id: 'scifi_hard', label: 'Ficção científica hard' },
    { id: 'scifi_soft', label: 'Ficção científica soft' },
    { id: 'scifi_space_opera', label: 'Ópera espacial' },
    { id: 'scifi_cyberpunk', label: 'Cyberpunk' },
    { id: 'scifi_steampunk', label: 'Steampunk' },
    { id: 'scifi_post_apocalyptic', label: 'Pós-apocalíptico' },
    { id: 'scifi_dystopia', label: 'Distopia' },
    { id: 'scifi_utopia', label: 'Utopia' },
    { id: 'scifi_time_travel', label: 'Viagem no tempo' },
    { id: 'scifi_alien_invasion', label: 'Invasão alienígena' },
    { id: 'scifi_first_contact', label: 'Primeiro contato' },
    { id: 'scifi_military', label: 'Ficção científica militar' },
    { id: 'scifi_biopunk', label: 'Biopunk' },
    { id: 'scifi_ai_robots', label: 'Robôs e inteligência artificial' },
  ],
  musical: [
    { id: 'musical_backstage', label: 'Musical de bastidores' },
    { id: 'musical_integrated', label: 'Musical integrado' },
    { id: 'musical_revue', label: 'Musical de revista' },
    { id: 'musical_romantic', label: 'Musical romântico' },
    { id: 'musical_comedy', label: 'Musical de comédia' },
    { id: 'musical_dramatic', label: 'Musical dramático' },
    { id: 'musical_biographical', label: 'Musical biográfico' },
    { id: 'musical_jukebox', label: 'Jukebox Musical' },
    { id: 'musical_rock', label: 'Rock Musical' },
    { id: 'musical_animation', label: 'Musical de animação' },
    { id: 'musical_fantasy', label: 'Musical de fantasia' },
  ],
  horror: [
    { id: 'horror_slasher', label: 'Slasher' },
    { id: 'horror_supernatural', label: 'Terror sobrenatural' },
    { id: 'horror_psychological', label: 'Terror psicológico' },
    { id: 'horror_body', label: 'Body horror' },
    { id: 'horror_zombie', label: 'Zumbis' },
    { id: 'horror_found_footage', label: 'Found footage' },
    { id: 'horror_haunted', label: 'Casa mal-assombrada' },
    { id: 'horror_creature', label: 'Criatura / monstro' },
    { id: 'horror_folk', label: 'Folk horror' },
    { id: 'horror_comedy', label: 'Terror-comédia' },
  ],
  thriller: [
    { id: 'thriller_psychological', label: 'Thriller psicológico' },
    { id: 'thriller_police', label: 'Thriller policial' },
    { id: 'thriller_spy', label: 'Thriller de espionagem' },
    { id: 'thriller_political', label: 'Thriller político' },
    { id: 'thriller_legal', label: 'Thriller jurídico' },
    { id: 'thriller_conspiracy', label: 'Thriller de conspiração' },
    { id: 'thriller_action', label: 'Thriller de ação' },
    { id: 'thriller_erotic', label: 'Thriller erótico' },
    { id: 'thriller_tech', label: 'Thriller tecnológico' },
    { id: 'thriller_survival', label: 'Thriller de sobrevivência' },
    { id: 'thriller_supernatural', label: 'Thriller sobrenatural' },
    { id: 'thriller_medical', label: 'Thriller médico' },
    { id: 'thriller_mystery', label: 'Thriller de mistério' },
  ],
  western: [
    { id: 'western_classic', label: 'Western clássico' },
    { id: 'western_spaghetti', label: 'Spaghetti Western' },
    { id: 'western_revisionist', label: 'Western revisionista' },
    { id: 'western_acid', label: 'Acid Western' },
    { id: 'western_contemporary', label: 'Western contemporâneo' },
    { id: 'western_revenge', label: 'Western de vingança' },
    { id: 'western_outlaw', label: 'Western de fora da lei' },
    { id: 'western_cavalry', label: 'Western de cavalaria' },
    { id: 'western_frontier', label: 'Western de fronteira' },
    { id: 'western_musical', label: 'Western musical' },
    { id: 'western_twilight', label: 'Western crepuscular' },
    { id: 'western_horror', label: 'Western de horror' },
  ],
  noir: [
    { id: 'noir_classic', label: 'Classic Noir' },
    { id: 'noir_neo', label: 'Neo-noir' },
    { id: 'noir_tech', label: 'Tech-noir' },
    { id: 'noir_police', label: 'Noir policial' },
    { id: 'noir_detective', label: 'Noir de detetive' },
    { id: 'noir_psychological', label: 'Noir psicológico' },
    { id: 'noir_romantic', label: 'Noir romântico' },
    { id: 'noir_spy', label: 'Noir de espionagem' },
    { id: 'noir_futuristic', label: 'Noir futurista' },
    { id: 'noir_rural', label: 'Noir rural' },
  ],
}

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

const ALL_SUBGENRES = Object.values(SUBGENRES_BY_PRIMARY).flat()
const SUB_BY_ID = new Map(ALL_SUBGENRES.map((s) => [s.id, s]))
const MAIN_BY_ID = new Map(MAIN_GENRES.map((g) => [g.id, g]))
const SECONDARY_BY_ID = new Map([
  ...MAIN_GENRES.map((g) => [g.id, g]),
  ...SECONDARY_ONLY_GENRES.map((g) => [g.id, g]),
])

/** Tags legadas → destino no modelo novo. */
const LEGACY_TAG_MAP = {
  psychological_thriller: { subgenre: 'thriller_psychological', preferPrimary: 'thriller' },
  crime: { subgenre: 'thriller_police', preferPrimary: 'thriller', alsoSecondary: null },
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

export function labelForGenre(id) {
  const k = String(id || '').toLowerCase()
  return MAIN_BY_ID.get(k)?.label || SECONDARY_BY_ID.get(k)?.label || k
}

export function labelForSubgenre(id) {
  return SUB_BY_ID.get(String(id || '').toLowerCase())?.label || id
}

export function parentOfSubgenre(id) {
  const k = String(id || '').toLowerCase()
  for (const [parent, list] of Object.entries(SUBGENRES_BY_PRIMARY)) {
    if (list.some((s) => s.id === k)) return parent
  }
  return null
}

export function genreQuestionId(genreId) {
  return `tag_${String(genreId || '').toLowerCase()}`
}

export function subgenreQuestionId(subId) {
  return `sub_${String(subId || '').toLowerCase()}`
}

/**
 * Normaliza traits legados (só tags[]) → primaryGenre / subgenres / secondaryGenres.
 * Não apaga tags; só preenche campos novos se vazios.
 */
export function normalizeGenreTraits(raw = {}) {
  const tags = Array.isArray(raw.tags)
    ? raw.tags.map((t) => String(t).toLowerCase())
    : []

  let primaryGenre =
    raw.primaryGenre && isMainGenre(raw.primaryGenre)
      ? String(raw.primaryGenre).toLowerCase()
      : null

  let subgenres = Array.isArray(raw.subgenres)
    ? raw.subgenres.map((s) => String(s).toLowerCase())
    : []
  let secondaryGenres = Array.isArray(raw.secondaryGenres)
    ? raw.secondaryGenres.map((s) => String(s).toLowerCase())
    : []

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

  // Legado → subgêneros
  for (const t of tags) {
    const legacy = LEGACY_TAG_MAP[t]
    if (legacy?.subgenre && !subgenres.includes(legacy.subgenre)) {
      const parent = parentOfSubgenre(legacy.subgenre)
      if (!primaryGenre) primaryGenre = parent
      if (!primaryGenre || parent === primaryGenre) {
        subgenres.push(legacy.subgenre)
      }
    }
  }

  // Tags principais extras → secundários
  for (const t of tags) {
    if (!isSecondaryEligible(t)) continue
    if (t === primaryGenre) continue
    if (!secondaryGenres.includes(t)) secondaryGenres.push(t)
  }

  // Subgêneros inválidos pro principal atual
  if (primaryGenre) {
    const allowed = new Set(
      (SUBGENRES_BY_PRIMARY[primaryGenre] || []).map((s) => s.id),
    )
    subgenres = subgenres.filter((s) => allowed.has(s))
  } else {
    subgenres = []
  }

  secondaryGenres = secondaryGenres.filter(
    (s) => s !== primaryGenre && isSecondaryEligible(s),
  )

  // Sincroniza tags derivadas (compat nichos/admin antigo)
  const derivedTags = new Set(tags)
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
  if (subgenres.includes('thriller_police')) derivedTags.add('crime')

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
    studios: STUDIO_OPTIONS,
    /** compat: lista plana antiga */
    tags: [
      ...MAIN_GENRES,
      ...SECONDARY_ONLY_GENRES,
      { id: 'parody', label: 'Paródia (legado)' },
      { id: 'psychological_thriller', label: 'Thriller psicológico (legado)' },
      { id: 'crime', label: 'Policial / crime (legado)' },
      { id: 'spaghetti_western', label: 'Spaghetti western (legado)' },
      { id: 'slasher', label: 'Slasher (legado)' },
    ],
  }
}
