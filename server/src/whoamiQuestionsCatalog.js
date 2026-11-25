/**
 * Quem Sou Eu — catálogo v3
 * - gerais + gênero principal/secundário
 * - subgêneros liberados após SIM no gênero (e o jogo só destaca se for o principal)
 * - nichos liberados após SIM na pergunta-pai (reuso v2)
 */

import {
  SUBGENRES,
  SUBGENRE_FAMILIES,
  genreQuestionId,
  labelForGenre,
  subgenreQuestionId,
} from './whoamiGenreCatalog.js'
import {
  buildSubgenreNicheCategories,
  buildSubgenreNicheQuestions,
} from './whoamiSubgenreNiches.js'

function unlockYes(...questionIds) {
  return {
    any: questionIds.map((questionId) => ({ questionId, answer: 'yes' })),
  }
}

const SUBGENRE_CATEGORIES = SUBGENRE_FAMILIES.map((fam, i) => ({
  id: `subgenre_${fam}`,
  label: `Subgênero · ${labelForGenre(fam)}`,
  sort_order: 70 + i,
}))

export const WHOAMI_CATEGORIES_V2 = [
  { id: 'identity', label: 'Identidade', sort_order: 10 },
  { id: 'era', label: 'Época e origem', sort_order: 20 },
  { id: 'genre', label: 'Gênero', sort_order: 30 },
  { id: 'characters', label: 'Personagens', sort_order: 40 },
  { id: 'story', label: 'História', sort_order: 50 },
  { id: 'production', label: 'Curiosidades', sort_order: 60 },
  ...SUBGENRE_CATEGORIES,
  { id: 'niche_animation', label: 'Aprofundar · Animação', sort_order: 110 },
  { id: 'niche_horror', label: 'Aprofundar · Terror', sort_order: 120 },
  { id: 'niche_scifi', label: 'Aprofundar · Ficção científica', sort_order: 130 },
  { id: 'niche_action', label: 'Aprofundar · Ação', sort_order: 140 },
  { id: 'niche_comedy', label: 'Aprofundar · Comédia', sort_order: 150 },
  { id: 'niche_fantasy', label: 'Aprofundar · Fantasia', sort_order: 160 },
  { id: 'niche_adventure', label: 'Aprofundar · Aventura', sort_order: 165 },
  { id: 'niche_thriller', label: 'Aprofundar · Suspense e mistério', sort_order: 170 },
  { id: 'niche_drama', label: 'Aprofundar · Drama', sort_order: 180 },
  { id: 'niche_romance', label: 'Aprofundar · Romance', sort_order: 190 },
  { id: 'niche_western', label: 'Aprofundar · Faroeste', sort_order: 200 },
  { id: 'niche_war', label: 'Aprofundar · Guerra e história', sort_order: 210 },
  { id: 'niche_musical', label: 'Aprofundar · Musical', sort_order: 220 },
  { id: 'niche_documentary', label: 'Aprofundar · Documentário', sort_order: 230 },
  { id: 'niche_family', label: 'Aprofundar · Infantil e família', sort_order: 240 },
  ...buildSubgenreNicheCategories(300),
]

/** 50 gerais */
const GENERAL = [
  // Identidade 1–8
  { id: 'is_animation', category_id: 'identity', text: 'Sou uma animação?', sort_order: 10, rule: { type: 'format', value: 'animation' } },
  { id: 'is_live_action', category_id: 'identity', text: 'Sou um filme com atores reais?', sort_order: 20, rule: { type: 'format', value: 'live_action' } },
  { id: 'is_hybrid', category_id: 'identity', text: 'Misturo animação e live-action?', sort_order: 30, rule: { type: 'format', value: 'hybrid' } },
  { id: 'is_independent', category_id: 'identity', text: 'Sou uma produção independente?', sort_order: 40, rule: { type: 'bool', field: 'independent' } },
  { id: 'from_hollywood', category_id: 'identity', text: 'Sou uma produção de Hollywood?', sort_order: 50, rule: { type: 'region', aliases: ['eua', 'usa', 'us', 'united states', 'estados unidos', 'hollywood'] } },
  { id: 'is_adaptation', category_id: 'identity', text: 'Sou uma adaptação de outra obra?', sort_order: 60, rule: { type: 'bool', field: 'isAdaptation' } },
  { id: 'is_franchise', category_id: 'identity', text: 'Faço parte de uma franquia?', sort_order: 70, rule: { type: 'bool', field: 'franchise' } },
  { id: 'based_on_true', category_id: 'identity', text: 'Sou baseado em acontecimentos reais?', sort_order: 80, rule: { type: 'bool', field: 'basedOnTrueEvents' } },
  // Formato / público (ids de gênero, mas fora do placar de gêneros)
  { id: 'tag_documentary', category_id: 'identity', text: 'Sou um documentário?', sort_order: 90, rule: { type: 'genre_film', value: 'documentary' } },
  { id: 'tag_kids', category_id: 'identity', text: 'Sou um filme voltado ao público infantil ou familiar?', sort_order: 100, rule: { type: 'genre_film', value: 'kids' } },

  // Época 9–16
  { id: 'decade_pre_1970', category_id: 'era', text: 'Fui lançado antes de 1970?', sort_order: 10, rule: { type: 'year_range', min: 1888, max: 1969 } },
  { id: 'decade_70_89', category_id: 'era', text: 'Fui lançado entre 1970 e 1989?', sort_order: 20, rule: { type: 'year_range', min: 1970, max: 1989 } },
  { id: 'decade_90s', category_id: 'era', text: 'Fui lançado nos anos 90?', sort_order: 30, rule: { type: 'year_range', min: 1990, max: 1999 } },
  { id: 'decade_2000s', category_id: 'era', text: 'Fui lançado nos anos 2000?', sort_order: 40, rule: { type: 'year_range', min: 2000, max: 2009 } },
  { id: 'decade_2010s', category_id: 'era', text: 'Fui lançado nos anos 2010?', sort_order: 50, rule: { type: 'year_range', min: 2010, max: 2019 } },
  { id: 'decade_2020s', category_id: 'era', text: 'Fui lançado em 2020 ou depois?', sort_order: 60, rule: { type: 'year_gt', value: 2019 } },
  { id: 'from_usa', category_id: 'era', text: 'Sou uma produção americana?', sort_order: 70, rule: { type: 'region', aliases: ['eua', 'usa', 'us', 'united states', 'estados unidos'] } },
  { id: 'from_japan', category_id: 'era', text: 'Sou uma produção japonesa?', sort_order: 80, rule: { type: 'region', aliases: ['japão', 'japan', 'jp', 'japonesa'] } },

  // Gêneros (principal ou secundário → SIM; qualquer SIM libera os subgêneros da família)
  { id: 'tag_action', category_id: 'genre', text: 'Sou um filme de ação?', sort_order: 10, rule: { type: 'genre_film', value: 'action' } },
  { id: 'tag_adventure', category_id: 'genre', text: 'Sou um filme de aventura?', sort_order: 20, rule: { type: 'genre_film', value: 'adventure' } },
  { id: 'tag_comedy', category_id: 'genre', text: 'Sou uma comédia?', sort_order: 30, rule: { type: 'genre_film', value: 'comedy' } },
  { id: 'tag_crime', category_id: 'genre', text: 'Sou um filme de crime?', sort_order: 40, rule: { type: 'genre_film', value: 'crime' } },
  { id: 'tag_drama', category_id: 'genre', text: 'Sou um drama?', sort_order: 50, rule: { type: 'genre_film', value: 'drama' } },
  { id: 'tag_fantasy', category_id: 'genre', text: 'Sou uma fantasia?', sort_order: 60, rule: { type: 'genre_film', value: 'fantasy' } },
  { id: 'tag_scifi', category_id: 'genre', text: 'Sou uma ficção científica?', sort_order: 70, rule: { type: 'genre_film', value: 'scifi' } },
  { id: 'tag_war', category_id: 'genre', text: 'Sou um filme de guerra?', sort_order: 80, rule: { type: 'genre_film', value: 'war' } },
  { id: 'tag_mystery', category_id: 'genre', text: 'Sou um filme de mistério?', sort_order: 90, rule: { type: 'genre_film', value: 'mystery' } },
  { id: 'tag_musical', category_id: 'genre', text: 'Sou um musical?', sort_order: 100, rule: { type: 'genre_film', value: 'musical' } },
  { id: 'tag_romance', category_id: 'genre', text: 'Sou um romance?', sort_order: 110, rule: { type: 'genre_film', value: 'romance' } },
  { id: 'tag_thriller', category_id: 'genre', text: 'Sou um suspense / thriller?', sort_order: 120, rule: { type: 'genre_film', value: 'thriller' } },
  { id: 'tag_horror', category_id: 'genre', text: 'Sou um filme de terror?', sort_order: 130, rule: { type: 'genre_film', value: 'horror' } },
  { id: 'tag_western', category_id: 'genre', text: 'Sou um faroeste?', sort_order: 140, rule: { type: 'genre_film', value: 'western' } },

  // Personagens 27–36
  { id: 'prot_male', category_id: 'characters', text: 'Meu protagonista é homem?', sort_order: 10, rule: { type: 'bool_path', path: 'protagonist.male' } },
  { id: 'prot_female', category_id: 'characters', text: 'Minha protagonista é mulher?', sort_order: 20, rule: { type: 'bool_path', path: 'protagonist.female' } },
  { id: 'prot_young', category_id: 'characters', text: 'Meu protagonista é uma criança ou adolescente?', sort_order: 30, rule: { type: 'bool_path', path: 'protagonist.young' } },
  { id: 'prot_animal', category_id: 'characters', text: 'Meu protagonista é um animal?', sort_order: 40, rule: { type: 'bool_path', path: 'protagonist.animal' } },
  { id: 'prot_fantastical', category_id: 'characters', text: 'Meu protagonista é uma criatura fantástica?', sort_order: 50, rule: { type: 'bool_path', path: 'protagonist.fantastical' } },
  { id: 'prot_alien', category_id: 'characters', text: 'Meu protagonista é um extraterrestre?', sort_order: 60, rule: { type: 'bool_path', path: 'protagonist.alien' } },
  { id: 'prot_robot', category_id: 'characters', text: 'Meu protagonista é um robô?', sort_order: 70, rule: { type: 'species_includes', value: 'robot', aliases: ['robô', 'android'] } },
  { id: 'prot_multiple', category_id: 'characters', text: 'Tenho mais de um protagonista?', sort_order: 80, rule: { type: 'bool_path', path: 'protagonist.multiple' } },
  { id: 'has_antagonist', category_id: 'characters', text: 'Tenho um antagonista principal?', sort_order: 90, rule: { type: 'bool_path', path: 'antagonist.exists' } },
  { id: 'prot_powers', category_id: 'characters', text: 'Meu protagonista possui poderes ou habilidades sobrenaturais?', sort_order: 100, rule: { type: 'bool_path', path: 'protagonist.powers' } },

  // História 37–44
  { id: 'story_past', category_id: 'story', text: 'Minha história acontece no passado?', sort_order: 10, rule: { type: 'bool_path', path: 'story.inPast' } },
  { id: 'story_future', category_id: 'story', text: 'Minha história acontece no futuro?', sort_order: 20, rule: { type: 'bool_path', path: 'story.future' } },
  { id: 'story_space', category_id: 'story', text: 'Minha história acontece no espaço?', sort_order: 30, rule: { type: 'bool_path', path: 'story.inSpace' } },
  { id: 'story_city', category_id: 'story', text: 'Minha história se passa principalmente em uma cidade?', sort_order: 40, rule: { type: 'bool_path', path: 'story.inCity' } },
  { id: 'story_journey', category_id: 'story', text: 'Minha história envolve uma jornada ou viagem?', sort_order: 50, rule: { type: 'bool_path', path: 'story.journey' } },
  { id: 'story_investigation', category_id: 'story', text: 'Minha história envolve uma investigação?', sort_order: 60, rule: { type: 'bool_path', path: 'story.investigation' } },
  { id: 'story_survival', category_id: 'story', text: 'Minha história envolve sobrevivência?', sort_order: 70, rule: { type: 'bool_path', path: 'story.survival' } },
  { id: 'story_war', category_id: 'story', text: 'Minha história envolve uma guerra ou conflito armado?', sort_order: 80, rule: { type: 'bool_path', path: 'story.war' } },

  // Produção (Oscar separado: qualquer categoria × Melhor Filme)
  { id: 'prod_oscar', category_id: 'production', text: 'Ganhei pelo menos um Oscar (em qualquer categoria)?', sort_order: 10, rule: { type: 'bool_path', path: 'production.oscar' } },
  { id: 'prod_oscar_nom', category_id: 'production', text: 'Fui indicado ao Oscar (em qualquer categoria)?', sort_order: 20, rule: { type: 'bool_path', path: 'production.oscarNominated' } },
  { id: 'prod_oscar_bp_nom', category_id: 'production', text: 'Fui indicado ao Oscar de Melhor Filme?', sort_order: 25, rule: { type: 'bool_path', path: 'production.oscarBestPictureNom' } },
  { id: 'prod_oscar_bp', category_id: 'production', text: 'Ganhei o Oscar de Melhor Filme?', sort_order: 28, rule: { type: 'bool_path', path: 'production.oscarBestPicture' } },
  { id: 'based_on_book', category_id: 'production', text: 'Sou baseado em um livro?', sort_order: 30, rule: { type: 'bool', field: 'basedOnBook' } },
  { id: 'prod_from_comics', category_id: 'production', text: 'Sou baseado em uma história em quadrinhos?', sort_order: 40, rule: { type: 'bool_path', path: 'production.adaptedFromComics' } },
  { id: 'prod_from_game', category_id: 'production', text: 'Sou baseado em um videogame?', sort_order: 50, rule: { type: 'bool_path', path: 'production.adaptedFromGame' } },
  { id: 'prod_is_remake', category_id: 'production', text: 'Sou um remake de outro filme?', sort_order: 60, rule: { type: 'bool_path', path: 'production.isRemake' } },
].map((q) => ({ ...q, unlock: null, tier: 'general' }))

function niche(category_id, unlock, items) {
  return items.map((q, i) => ({
    ...q,
    category_id,
    sort_order: (i + 1) * 10,
    unlock,
    tier: 'niche',
  }))
}

const NICHE_ANIMATION = niche('niche_animation', unlockYes('is_animation'), [
  { id: 'anim_2d', text: 'Sou uma animação 2D?', rule: { type: 'bool_path', path: 'production.animation2d' } },
  { id: 'anim_3d', text: 'Sou uma animação 3D?', rule: { type: 'bool_path', path: 'production.animation3d' } },
  { id: 'anim_stop_motion', text: 'Utilizo a técnica de stop-motion?', rule: { type: 'bool_path', path: 'production.stopMotion' } },
  { id: 'anim_anime', text: 'Sou um anime japonês?', rule: { type: 'bool_path', path: 'production.anime' } },
  { id: 'anim_anthropomorphic', text: 'Meu protagonista é um animal antropomórfico?', rule: { type: 'bool_path', path: 'protagonist.anthropomorphic' } },
  { id: 'anim_fairy_tale', text: 'Minha história é baseada em um conto de fadas?', rule: { type: 'bool_path', path: 'story.fairyTale' } },
  { id: 'anim_musical', text: 'Sou um musical animado?', rule: { type: 'bool_path', path: 'production.animatedMusical' } },
  { id: 'anim_hand_drawn', text: 'Minha animação utiliza uma estética semelhante a desenhos feitos à mão?', rule: { type: 'bool_path', path: 'production.handDrawnLook' } },
  { id: 'anim_franchise', text: 'Faço parte de uma franquia de animação?', rule: { type: 'bool', field: 'franchise' } },
])

const NICHE_HORROR = niche('niche_horror', unlockYes('tag_horror'), [
  { id: 'horror_supernatural', text: 'Minha história envolve elementos sobrenaturais?', rule: { type: 'bool_path', path: 'story.supernaturalThreat' } },
  { id: 'horror_possession', text: 'Minha história envolve possessão demoníaca?', rule: { type: 'bool_path', path: 'story.possession' } },
  { id: 'horror_human_killer', text: 'Meu antagonista é um assassino humano?', rule: { type: 'bool_path', path: 'antagonist.humanKiller' } },
  { id: 'horror_monster', text: 'Meu antagonista é uma criatura ou monstro?', rule: { type: 'bool_path', path: 'antagonist.monster' } },
])

const NICHE_SCIFI = niche('niche_scifi', unlockYes('tag_scifi'), [
  { id: 'scifi_space_travel', text: 'Minha história envolve viagens espaciais?', rule: { type: 'bool_path', path: 'story.spaceTravel' } },
  { id: 'scifi_aliens', text: 'Minha história envolve extraterrestres?', rule: { type: 'bool_path', path: 'story.aliens' } },
  { id: 'scifi_ai', text: 'Minha história envolve inteligência artificial?', rule: { type: 'bool_path', path: 'story.ai' } },
  { id: 'scifi_robots', text: 'Minha história envolve robôs ou androides?', rule: { type: 'bool_path', path: 'story.robots' } },
  { id: 'scifi_experiments', text: 'Minha história envolve experimentos científicos?', rule: { type: 'bool_path', path: 'story.scienceExperiments' } },
  { id: 'scifi_vr', text: 'Minha história apresenta uma realidade virtual ou simulada?', rule: { type: 'bool_path', path: 'story.virtualReality' } },
])

const NICHE_ACTION = niche('niche_action', unlockYes('tag_action'), [
  { id: 'action_rescue', text: 'Minha história envolve uma missão de resgate?', rule: { type: 'bool_path', path: 'story.rescue' } },
  { id: 'action_crime_org', text: 'Minha história envolve uma organização criminosa?', rule: { type: 'bool_path', path: 'story.crimeOrg' } },
  { id: 'action_save_world', text: 'Meu protagonista precisa impedir uma ameaça de grandes proporções?', rule: { type: 'bool_path', path: 'story.saveWorld' } },
  { id: 'action_single_location', text: 'Quase toda a ação acontece num único lugar (prédio, avião, navio)?', rule: { type: 'bool_path', path: 'story.singleLocation' } },
  { id: 'action_hostages', text: 'Minha história envolve reféns?', rule: { type: 'bool_path', path: 'story.hostages' } },
  { id: 'action_one_day', text: 'Tudo acontece em um único dia ou noite?', rule: { type: 'bool_path', path: 'story.oneDay' } },
])

const NICHE_COMEDY = niche('niche_comedy', unlockYes('tag_comedy'), [
  { id: 'comedy_duo', text: 'Minha história envolve uma dupla de protagonistas cômicos?', rule: { type: 'bool_path', path: 'protagonist.comedyDuo' } },
  { id: 'comedy_fantasy', text: 'Minha comédia envolve elementos de fantasia?', rule: { type: 'genres_all', values: ['comedy', 'fantasy'] } },
  { id: 'comedy_workplace', text: 'Minha comédia se passa num ambiente de trabalho?', rule: { type: 'bool_path', path: 'story.workplace' } },
  { id: 'comedy_family', text: 'Minha comédia gira em torno de uma família?', rule: { type: 'bool_path', path: 'story.familyComedy' } },
  { id: 'comedy_comeback', text: 'Meu protagonista é um fracassado tentando dar a volta por cima?', rule: { type: 'bool_path', path: 'story.loserComeback' } },
])

const NICHE_FANTASY = niche(
  'niche_fantasy',
  unlockYes('tag_fantasy'),
  [
    { id: 'fantasy_magic', text: 'Minha história envolve magia?', rule: { type: 'bool_path', path: 'story.magic' } },
    { id: 'fantasy_fictional_world', text: 'Minha história acontece em um mundo fictício?', rule: { type: 'bool_path', path: 'story.fantasyWorld' } },
    { id: 'fantasy_dragons', text: 'Existem dragões ou outras criaturas mitológicas?', rule: { type: 'bool_path', path: 'story.mythicalCreatures' } },
    { id: 'fantasy_prophecy', text: 'Minha história envolve uma profecia?', rule: { type: 'bool_path', path: 'story.prophecy' } },
    { id: 'fantasy_kingdoms', text: 'Minha história apresenta reinos e monarquias?', rule: { type: 'bool_path', path: 'story.kingdom' } },
    { id: 'fantasy_special_destiny', text: 'Meu protagonista possui uma origem ou destino especial?', rule: { type: 'bool_path', path: 'protagonist.specialDestiny' } },
    { id: 'fantasy_good_vs_evil', text: 'Minha história envolve uma batalha entre o bem e o mal?', rule: { type: 'bool_path', path: 'story.goodVsEvil' } },
  ],
)

const NICHE_ADVENTURE = niche('niche_adventure', unlockYes('tag_adventure'), [
  { id: 'fantasy_macguffin', text: 'Meu protagonista precisa destruir ou encontrar um objeto poderoso?', rule: { type: 'bool_path', path: 'story.powerfulObject' } },
  { id: 'adventure_ordinary_hero', text: 'Meu protagonista é uma pessoa comum arrastada para a aventura?', rule: { type: 'bool_path', path: 'story.reluctantHero' } },
  { id: 'adventure_exotic_place', text: 'Minha aventura acontece num lugar exótico ou distante?', rule: { type: 'bool_path', path: 'story.exoticLocation' } },
  { id: 'adventure_group', text: 'Meu protagonista parte em aventura com um grupo?', rule: { type: 'bool_path', path: 'story.groupQuest' } },
  { id: 'adventure_animal', text: 'Meu protagonista tem um animal como companheiro?', rule: { type: 'bool_path', path: 'story.animalCompanion' } },
  { id: 'adventure_return_home', text: 'O objetivo é voltar para casa?', rule: { type: 'bool_path', path: 'story.returnHome' } },
])

const NICHE_THRILLER = niche('niche_thriller', unlockYes('tag_thriller', 'tag_mystery'), [
  { id: 'thriller_crime_invest', text: 'Minha história envolve uma investigação criminal?', rule: { type: 'bool_path', path: 'story.investigation' } },
  { id: 'thriller_identity', text: 'O protagonista está tentando descobrir a identidade de alguém?', rule: { type: 'bool_path', path: 'story.identityMystery' } },
  { id: 'thriller_twist', text: 'Minha história possui uma grande reviravolta?', rule: { type: 'bool_path', path: 'story.bigTwist' } },
  { id: 'thriller_hunted', text: 'Meu protagonista está sendo perseguido?', rule: { type: 'bool_path', path: 'story.hunted' } },
  { id: 'thriller_solve_crime', text: 'Minha história envolve um crime que precisa ser solucionado?', rule: { type: 'bool_path', path: 'story.crime' } },
  { id: 'thriller_trust', text: 'Meu protagonista não pode confiar nas pessoas ao seu redor?', rule: { type: 'bool_path', path: 'story.trustIssues' } },
])

const NICHE_DRAMA = niche('niche_drama', unlockYes('tag_drama'), [
  { id: 'drama_inequality', text: 'Minha história aborda desigualdade social?', rule: { type: 'bool_path', path: 'story.socialInequality' } },
  { id: 'drama_addiction', text: 'Meu protagonista enfrenta algum tipo de vício?', rule: { type: 'bool_path', path: 'protagonist.addiction' } },
  { id: 'drama_personal_tragedy', text: 'Minha história envolve uma tragédia pessoal?', rule: { type: 'bool_path', path: 'story.personalTragedy' } },
  { id: 'drama_discrimination', text: 'Minha história envolve preconceito ou discriminação?', rule: { type: 'bool_path', path: 'story.discrimination' } },
])

const NICHE_ROMANCE = niche('niche_romance', unlockYes('tag_romance'), [
  { id: 'romance_couple', text: 'Minha história acompanha um casal como protagonistas?', rule: { type: 'bool_path', path: 'story.coupleLeads' } },
  { id: 'romance_forbidden', text: 'Meu romance é proibido?', rule: { type: 'bool_path', path: 'story.forbiddenLove' } },
  { id: 'romance_impossible', text: 'Minha história envolve um amor impossível?', rule: { type: 'bool_path', path: 'story.impossibleLove' } },
  { id: 'romance_triangle', text: 'Minha história envolve um triângulo amoroso?', rule: { type: 'bool_path', path: 'story.loveTriangle' } },
  { id: 'romance_separation', text: 'O casal protagonista enfrenta uma separação?', rule: { type: 'bool_path', path: 'story.coupleSeparation' } },
  { id: 'romance_class', text: 'Minha história apresenta um romance entre pessoas de classes sociais diferentes?', rule: { type: 'bool_path', path: 'story.classDifferenceRomance' } },
  { id: 'romance_love_at_first', text: 'Minha história envolve um amor à primeira vista?', rule: { type: 'bool_path', path: 'story.loveAtFirstSight' } },
])

const NICHE_WESTERN = niche('niche_western', unlockYes('tag_western'), [
  { id: 'western_old_west', text: 'Minha história acontece no Velho Oeste americano?', rule: { type: 'bool_path', path: 'story.oldWest' } },
  { id: 'western_gunslinger', text: 'Meu protagonista é um pistoleiro?', rule: { type: 'bool_path', path: 'protagonist.gunslinger' } },
  { id: 'western_land', text: 'Minha história envolve disputas por terras?', rule: { type: 'bool_path', path: 'story.landDispute' } },
  { id: 'western_sheriff', text: 'Minha história envolve xerifes e foras da lei?', rule: { type: 'bool_path', path: 'story.sheriffOutlaws' } },
  { id: 'western_bounty', text: 'Meu protagonista é um caçador de recompensas?', rule: { type: 'bool_path', path: 'protagonist.bountyHunter' } },
  { id: 'western_indigenous', text: 'Minha história envolve conflitos entre colonizadores e povos indígenas?', rule: { type: 'bool_path', path: 'story.indigenousConflict' } },
  { id: 'western_duel', text: 'Minha história apresenta duelos de armas?', rule: { type: 'bool_path', path: 'story.gunDuel' } },
])

const NICHE_WAR = niche('niche_war', unlockYes('tag_war', 'story_war'), [
  { id: 'war_real_battle', text: 'Minha história é baseada em uma batalha real?', rule: { type: 'bool_path', path: 'story.realBattle' } },
  { id: 'war_soldier', text: 'Meu protagonista é um soldado?', rule: { type: 'bool_path', path: 'protagonist.soldier' } },
  { id: 'war_military_group', text: 'Minha história acompanha um grupo de militares?', rule: { type: 'bool_path', path: 'story.militaryGroup' } },
  { id: 'war_holocaust', text: 'Minha história envolve o Holocausto?', rule: { type: 'bool_path', path: 'story.holocaust' } },
  { id: 'war_revolution', text: 'Minha história acontece durante uma revolução?', rule: { type: 'bool_path', path: 'story.revolution' } },
  { id: 'war_historical_figure', text: 'Minha história retrata uma figura histórica conhecida?', rule: { type: 'bool_path', path: 'story.historicalFigure' } },
  { id: 'war_cold_war', text: 'Minha história aborda a Guerra Fria?', rule: { type: 'bool_path', path: 'story.coldWar' } },
])

const NICHE_MUSICAL = niche(
  'niche_musical',
  unlockYes('tag_musical', 'anim_musical'),
  [
    { id: 'musical_singing', text: 'Meus personagens cantam durante a história?', rule: { type: 'bool_path', path: 'story.charactersSing' } },
    { id: 'musical_dancing', text: 'Meus personagens dançam em números musicais?', rule: { type: 'bool_path', path: 'story.musicalNumbers' } },
    { id: 'musical_music_world', text: 'Minha história acontece no mundo da música?', rule: { type: 'bool_path', path: 'story.musicIndustry' } },
    { id: 'musical_singer', text: 'Meu protagonista é um cantor ou músico?', rule: { type: 'bool_path', path: 'protagonist.musician' } },
    { id: 'musical_from_theatre', text: 'Sou baseado em um musical teatral?', rule: { type: 'bool_path', path: 'production.basedOnPlay' } },
    { id: 'musical_original_songs', text: 'Minha trilha sonora é composta principalmente por músicas originais?', rule: { type: 'bool_path', path: 'production.originalSongs' } },
    { id: 'musical_band', text: 'Minha história envolve uma banda ou grupo musical?', rule: { type: 'bool_path', path: 'story.band' } },
  ],
)

const NICHE_DOC = niche('niche_documentary', unlockYes('tag_documentary', 'based_on_true'), [
  { id: 'doc_real_people', text: 'Minha história acompanha pessoas reais?', rule: { type: 'bool_path', path: 'production.realPeople' } },
  { id: 'doc_interviews', text: 'Sou baseado principalmente em entrevistas?', rule: { type: 'bool_path', path: 'production.interviews' } },
  { id: 'doc_environment', text: 'Abordo questões ambientais ou da natureza?', rule: { type: 'bool_path', path: 'story.environment' } },
  { id: 'doc_historical_event', text: 'Minha história envolve um acontecimento histórico real?', rule: { type: 'bool_path', path: 'story.historicalEvent' } },
  { id: 'doc_investigative', text: 'Sou um documentário investigativo?', rule: { type: 'bool_path', path: 'production.investigativeDoc' } },
  { id: 'doc_one_person', text: 'Acompanho a vida de uma pessoa específica?', rule: { type: 'bool_path', path: 'production.biographyDoc' } },
  { id: 'doc_music', text: 'Sou um documentário sobre música ou artistas?', rule: { type: 'bool_path', path: 'production.musicDoc' } },
  { id: 'doc_archive', text: 'Utilizo imagens de arquivo como parte importante da narrativa?', rule: { type: 'bool_path', path: 'production.archiveFootage' } },
])

const NICHE_FAMILY = niche(
  'niche_family',
  // Só após confirmar público infantil/familiar — não liberar por adolescente em terror
  unlockYes('tag_kids'),
  [
    { id: 'family_child_lead', text: 'Meu protagonista é uma criança?', rule: { type: 'bool_path', path: 'protagonist.child' } },
    { id: 'family_family_leads', text: 'Minha história é protagonizada por uma família?', rule: { type: 'bool_path', path: 'story.familyLeads' } },
    { id: 'family_talking_animals', text: 'Minha história envolve animais que falam?', rule: { type: 'bool_path', path: 'story.talkingAnimals' } },
    { id: 'family_moral', text: 'Minha história possui uma lição moral explícita?', rule: { type: 'bool_path', path: 'story.moralLesson' } },
    { id: 'family_fairy_tale', text: 'Minha história é baseada em um conto infantil?', rule: { type: 'bool_path', path: 'story.fairyTale' } },
    { id: 'family_absent_parents', text: 'Meu protagonista precisa lidar com a ausência dos pais?', rule: { type: 'bool_path', path: 'story.absentParents' } },
    { id: 'family_creature_friend', text: 'Minha história envolve amizade entre uma criança e uma criatura?', rule: { type: 'bool_path', path: 'story.childCreatureFriendship' } },
  ],
)

/**
 * 1 pergunta por subgênero, guardada na família "casa" (families[0]).
 * Compartilhados aparecem em todas as famílias (rule.families) e liberam com
 * SIM em qualquer gênero da família — principal ou secundário.
 */
function buildSubgenreQuestions() {
  const order = new Map()
  return SUBGENRES.map((sub) => {
    const home = sub.families[0]
    const n = (order.get(home) || 0) + 1
    order.set(home, n)
    return {
      id: subgenreQuestionId(sub.id),
      category_id: `subgenre_${home}`,
      text: `Meu subgênero é ${sub.label}?`,
      sort_order: n * 10,
      rule: { type: 'subgenre', value: sub.id, families: sub.families },
      unlock: unlockYes(...sub.families.map(genreQuestionId)),
      tier: 'subgenre',
    }
  })
}

const SUBGENRE_QUESTIONS = buildSubgenreQuestions()

const SUBGENRE_NICHE_QUESTIONS = buildSubgenreNicheQuestions(unlockYes)

export const WHOAMI_QUESTIONS_V2 = [
  ...GENERAL,
  ...SUBGENRE_QUESTIONS,
  ...NICHE_ANIMATION,
  ...NICHE_HORROR,
  ...NICHE_SCIFI,
  ...NICHE_ACTION,
  ...NICHE_COMEDY,
  ...NICHE_FANTASY,
  ...NICHE_ADVENTURE,
  ...NICHE_THRILLER,
  ...NICHE_DRAMA,
  ...NICHE_ROMANCE,
  ...NICHE_WESTERN,
  ...NICHE_WAR,
  ...NICHE_MUSICAL,
  ...NICHE_DOC,
  ...NICHE_FAMILY,
  ...SUBGENRE_NICHE_QUESTIONS,
]

/** Resposta do histórico libera a pergunta? */
export function isWhoamiQuestionUnlocked(question, answerById) {
  const unlock = question?.unlock
  if (!unlock || !Array.isArray(unlock.any) || unlock.any.length === 0) {
    return true
  }
  return unlock.any.some((cond) => {
    const got = answerById?.get?.(cond.questionId) ?? answerById?.[cond.questionId]
    return got === (cond.answer || 'yes')
  })
}
