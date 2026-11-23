/**
 * Gera server/src/whoamiSubgenreNiches.js a partir das listas curadas.
 *   node scripts/gen_subgenre_niches.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {Record<string, { parent: string, label: string, items: string[] }>} */
const RAW = {
  action_martial_arts: {
    parent: 'action',
    label: 'Artes marciais',
    items: [
      'Torneio ou campeonato de luta',
      'Mestre e discípulo',
      'Protagonista adolescente',
      'Protagonista mulher',
      'Artes marciais japonesas ou ninjas',
      'Lutas em ringue ou octógono',
      'Lutas com armas brancas',
      'Herói lutando em país estrangeiro',
      'Elementos místicos ou sobrenaturais',
      'Baseado em lutador real',
    ],
  },
  action_kung_fu: {
    parent: 'action',
    label: 'Kung Fu',
    items: [
      'Templo Shaolin ou monges',
      'Estilos de animais ou estilo bêbado',
      'Herói histórico chinês real',
      'Invasores estrangeiros como vilões',
      'Ambientado na China imperial',
      'Voos e saltos impossíveis',
      'Tom de comédia',
      'Protagonista ocidental',
      'Escolas de kung fu rivais',
      'Técnica ou manual secreto',
    ],
  },
  action_gun_fu: {
    parent: 'action',
    label: 'Gun Fu',
    items: [
      'Protagonista é matador profissional',
      'Aposentado que volta à ativa',
      'Sociedade secreta de assassinos',
      'Uma arma em cada mão',
      'Futuro distópico',
      'Protege uma criança ou inocente',
      'Protagonista mulher',
      'Recompensa pela cabeça do herói',
      'Tom cômico ou exagerado',
      'Habilidades sobre-humanas',
    ],
  },
  action_police: {
    parent: 'action',
    label: 'Ação policial',
    items: [
      'Dupla de parceiros',
      'Policial infiltrado',
      'Policial corrupto na trama',
      'Herói suspenso ou afastado',
      'Fora da sua jurisdição',
      'Tom de comédia',
      'Tropa de elite ou SWAT',
      'Tráfico de drogas',
      'Bomba ou contagem regressiva',
      'Veterano perto de se aposentar',
    ],
  },
  action_military: {
    parent: 'action',
    label: 'Ação militar',
    items: [
      'Segunda Guerra Mundial',
      'Oriente Médio ou Afeganistão',
      'Forças especiais',
      'Atrás das linhas inimigas',
      'Combate aéreo',
      'Equipe de desajustados ou condenados',
      'Um homem só contra um exército',
      'Baseado em operação real',
      'Inimigo não humano',
      'Maior parte da equipe morre',
    ],
  },
  action_spy: {
    parent: 'action',
    label: 'Ação de espionagem',
    items: [
      'Ambientado na Guerra Fria',
      'Traidor dentro da agência',
      'Agente sem memória',
      'Esconde a profissão da família',
      'Protagonista mulher',
      'Tom de comédia',
      'Gadgets e engenhocas',
      'Novato sendo recrutado',
      'Romance com espião rival',
      'Agente aposentado volta à ativa',
    ],
  },
  action_revenge: {
    parent: 'action',
    label: 'Filme de vingança',
    items: [
      'Família assassinada',
      'Vingadora mulher',
      'Vingança por violência sexual',
      'Herói deixado para morrer',
      'Cidadão comum, sem treino',
      'Vingança planejada em segredo',
      'Ambientado em época antiga',
      'Anos entre o crime e a vingança',
      'Elemento sobrenatural',
      'Vingador morre no final',
    ],
  },
  action_survival: {
    parent: 'action',
    label: 'Ação de sobrevivência',
    items: [
      'Baseado em história real',
      'Queda de avião',
      'Neve ou montanha',
      'Mar ou naufrágio',
      'Selva ou floresta',
      'Espaço sideral',
      'Ataque de animal',
      'Desastre natural',
      'Protagonista sozinho',
      'Caçado por outras pessoas',
    ],
  },
  action_superhero: {
    parent: 'action',
    label: 'Ação de super-heróis',
    items: [
      'Filme de origem do herói',
      'Equipe de heróis',
      'Herói sem superpoderes',
      'Poderes por acidente ou mutação',
      'Herói alienígena ou divino',
      'Anti-herói como protagonista',
      'Protagonista mulher',
      'Herói adolescente',
      'Governo contra os heróis',
      'Parte de um universo compartilhado',
    ],
  },
  action_chase: {
    parent: 'action',
    label: 'Ação de perseguição',
    items: [
      'Perseguidor implacável',
      'Herói acusado injustamente',
      'Motorista ou piloto profissional',
      'Rachas ou corridas de rua',
      'Viagem pela estrada',
      'Deserto como cenário',
      'Fugindo da polícia',
      'Perseguição a pé',
      'Escoltando alguém',
      'Corrida contra o relógio',
    ],
  },
}

function keyFromLabel(text, i) {
  const base = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 36)
  return base || `q${i + 1}`
}

function questionText(label) {
  const t = String(label).trim()
  if (t.endsWith('?')) return t
  // frases nominais → pergunta SIM/NÃO natural
  return `A trama envolve: ${t.charAt(0).toLowerCase()}${t.slice(1)}?`
}

// Continuação carregada do arquivo de dados se existir
const morePath = path.join(__dirname, 'subgenre_niches_data.json')
if (fs.existsSync(morePath)) {
  const more = JSON.parse(fs.readFileSync(morePath, 'utf8'))
  Object.assign(RAW, more)
}

const usedKeys = new Map()
const niches = {}
for (const [subId, def] of Object.entries(RAW)) {
  const keys = new Set()
  const questions = def.items.map((label, i) => {
    let key = keyFromLabel(label, i)
    if (keys.has(key)) key = `${key}_${i + 1}`
    keys.add(key)
    return { key, text: questionText(label), label }
  })
  niches[subId] = {
    parent: def.parent,
    label: def.label,
    questions,
  }
  usedKeys.set(subId, questions.length)
}

const outPath = path.join(__dirname, '../src/whoamiSubgenreNiches.js')
const body = `/**
 * Nichos por subgênero — gerado por scripts/gen_subgenre_niches.mjs
 * NÃO editar à mão; rode o gerador após atualizar os dados.
 */

export const SUBGENRE_NICHES = ${JSON.stringify(niches, null, 2)}

export function subgenreNicheCategoryId(subId) {
  return \`niche_sg_\${subId}\`
}

export function subgenreNicheQuestionId(subId, key) {
  return \`sg_\${subId}_\${key}\`
}

export function buildSubgenreNicheCategories(sortStart = 300) {
  return Object.entries(SUBGENRE_NICHES).map(([subId, def], i) => ({
    id: subgenreNicheCategoryId(subId),
    label: \`Nicho · \${def.label}\`,
    sort_order: sortStart + i,
  }))
}

export function buildSubgenreNicheQuestions(unlockYes) {
  const out = []
  for (const [subId, def] of Object.entries(SUBGENRE_NICHES)) {
    const cat = subgenreNicheCategoryId(subId)
    const unlock = unlockYes(\`sub_\${subId}\`)
    def.questions.forEach((q, i) => {
      out.push({
        id: subgenreNicheQuestionId(subId, q.key),
        category_id: cat,
        text: q.text,
        sort_order: (i + 1) * 10,
        rule: { type: 'subDeep', subgenre: subId, key: q.key },
        unlock,
        tier: 'niche_subgenre',
      })
    })
  }
  return out
}

export function publicSubgenreNicheMeta() {
  return Object.entries(SUBGENRE_NICHES).map(([id, def]) => ({
    id,
    parent: def.parent,
    label: def.label,
    questions: def.questions.map((q) => ({ key: q.key, label: q.label, text: q.text })),
  }))
}
`

fs.writeFileSync(outPath, body)
const totalQ = Object.values(niches).reduce((n, d) => n + d.questions.length, 0)
console.log(`OK ${Object.keys(niches).length} subgêneros · ${totalQ} perguntas → ${outPath}`)
