import {
  addScores,
  createScores,
  shuffle,
  type GameAction,
  type GameContext,
  type GameModule,
  type GameState,
  type GameView,
  type ViewAction,
} from '../core'
import {
  inventoryItems,
  islandEvents,
  objectives,
  resourceNames,
  resources,
  type InventoryItem,
  type IslandEffects,
  type Objective,
  type Resource,
} from './content'

const plans = [
  { label: 'Reforçar o acampamento', value: 'shelter', detail: '+2 de proteção coletiva nesta noite.' },
  { label: 'Investigar a costa', value: 'scout', detail: 'Cada exploração rende +1 de progresso.' },
  { label: 'Preparar provisões', value: 'supplies', detail: 'Coleta de comida e água rende +1.' },
] as const
type Plan = (typeof plans)[number]['value']

const activities = [
  { label: 'Coletar comida', value: 'food', cost: 1 },
  { label: 'Buscar água', value: 'water', cost: 1 },
  { label: 'Juntar madeira', value: 'wood', cost: 1 },
  { label: 'Explorar a trilha', value: 'explore', cost: 3 },
  { label: 'Reforçar o abrigo (1 madeira)', value: 'reinforce', cost: 1 },
  { label: 'Descansar e recuperar energia', value: 'rest', cost: 0 },
] as const
type Activity = (typeof activities)[number]

interface Survivor {
  health: number
  energy: number
  supplies: Record<Resource, number>
  inventory: InventoryItem[]
  objective: Objective['id']
  explored: number
  reinforced: number
  trades: number
  ally?: string
}

interface Trade {
  from: string
  to: string
  offered: Resource
  requested: Resource
}

export interface IslandState extends GameState {
  phase: 'council' | 'expedition' | 'market' | 'reveal'
  seed: number
  rounds: number
  seconds: number
  harsh: boolean
  eventOrder: number[]
  shelter: number
  progress: number
  rescueTarget: number
  rescued: boolean
  people: Record<string, Survivor>
  votes: Record<string, Plan>
  plan?: Plan
  activities: Record<string, Activity['value']>
  tradeDrafts: Record<string, string>
  offers: Record<string, Trade>
  requests: Record<string, string>
  ready: string[]
  traded: string[]
  log: string[]
}

const moods = [
  { label: 'Todos os eventos', value: 'all' },
  { label: 'Clima', value: 'clima' },
  { label: 'Recursos', value: 'recursos' },
  { label: 'Exploração', value: 'exploração' },
  { label: 'Acampamento', value: 'acampamento' },
] as const

function initial(ctx: GameContext): IslandState {
  const selected = moods.find((mood) => mood.label === ctx.category)?.value
  const eligible = islandEvents
    .map((event, index) => ({ ...event, index }))
    .filter((event) => !selected || selected === 'all' || event.kind === selected)
  const events = shuffle(eligible, ctx.seed)
  const roles = shuffle(objectives, ctx.seed + 33)
  const people = Object.fromEntries(ctx.players.map((player, index) => [player.id, {
    health: 10,
    energy: 7,
    supplies: { food: 2 + index % 2, water: 2 + Number(index % 2 === 0), wood: 1 },
    inventory: [],
    objective: roles[index % roles.length].id,
    explored: 0,
    reinforced: 0,
    trades: 0,
  }]))
  return {
    phase: 'council',
    round: 1,
    rounds: Math.max(1, ctx.rounds),
    players: ctx.players,
    scores: createScores(ctx.players),
    complete: false,
    seed: ctx.seed,
    seconds: ctx.seconds || 45,
    harsh: ctx.settings.harsh === true,
    eventOrder: events.map((event) => event.index),
    shelter: 1,
    progress: 0,
    rescueTarget: 4 + ctx.players.length,
    rescued: false,
    people,
    votes: {},
    activities: {},
    tradeDrafts: {},
    offers: {},
    requests: {},
    ready: [],
    traded: [],
    log: [],
  }
}

function currentEvent(state: IslandState) {
  return islandEvents[state.eventOrder[(state.round - 1) % state.eventOrder.length]]
}

function living(state: IslandState): string[] {
  return state.players.filter((player) => state.people[player.id].health > 0).map((player) => player.id)
}

function nameOf(state: IslandState, id: string): string {
  return state.players.find((player) => player.id === id)?.name ?? 'Participante'
}

function clamp(value: number, limit: number) {
  return Math.max(0, Math.min(value, limit))
}

function without<T>(map: Record<string, T>, id: string): Record<string, T> {
  const rest = { ...map }
  delete rest[id]
  return rest
}

function choosePlan(state: IslandState): IslandState {
  const totals: Record<Plan, number> = { shelter: 0, scout: 0, supplies: 0 }
  Object.values(state.votes).forEach((vote) => { totals[vote]++ })
  const ordered = shuffle(plans, state.seed + state.round).sort((left, right) => totals[right.value] - totals[left.value])
  const plan = ordered[0]
  return {
    ...state,
    phase: 'expedition',
    plan: plan.value,
    log: [plan.label + ' venceu a votação. ' + plan.detail],
  }
}

function useItem(person: Survivor, item: InventoryItem): number {
  return Number(person.inventory.includes(item))
}

function collect(base: number, effect: number | undefined): number {
  return Math.max(0, base + (effect ?? 0))
}

function applyActivity(
  state: IslandState,
  id: string,
  action: Activity,
  event: IslandEffects,
): { survivor: Survivor; shelter: number; progress: number; line: string } {
  const previous = state.people[id]
  const survivor = { ...previous, supplies: { ...previous.supplies }, inventory: [...previous.inventory], energy: previous.energy - action.cost }
  const name = nameOf(state, id)
  if (resources.some((resource) => resource === action.value)) {
    const resource = action.value as Resource
    const tool = (resource === 'food' ? useItem(survivor, 'Rede') : resource === 'water' ? useItem(survivor, 'Cantil') : 0)
    const bonus = Number(state.plan === 'supplies' && resource !== 'wood')
    const gained = collect(2 + bonus + tool, event[resource])
    const actual = Math.min(12 - survivor.supplies[resource], gained)
    survivor.supplies[resource] += actual
    return { survivor, shelter: 0, progress: 0, line: name + ' coletou ' + actual + ' de ' + resourceNames[resource].toLowerCase() + '.' }
  }
  if (action.value === 'reinforce') {
    survivor.supplies.wood--
    survivor.reinforced++
    const shelter = 1 + useItem(survivor, 'Corda')
    return { survivor, shelter, progress: 0, line: name + ' reforçou o abrigo (+' + shelter + ' de proteção).' }
  }
  if (action.value === 'explore') {
    const itemPool = inventoryItems.filter((item) => !survivor.inventory.includes(item))
    const item = shuffle(itemPool, state.seed + state.round * 31 + state.players.findIndex((entry) => entry.id === id) * 77)[0]
    const progress = collect(2 + Number(state.plan === 'scout') + useItem(survivor, 'Mapa') + Number(item === 'Sinalizador') * 2, event.exploration)
    if (item) survivor.inventory.push(item)
    survivor.explored++
    return {
      survivor,
      shelter: 0,
      progress,
      line: name + ' explorou: +' + progress + ' de progresso' + (item ? ' e encontrou ' + item.toLowerCase() + '.' : '.'),
    }
  }
  survivor.energy = clamp(survivor.energy + 3, 10)
  survivor.health = clamp(survivor.health + 1 + useItem(survivor, 'Kit de primeiros socorros'), 10)
  return { survivor, shelter: 0, progress: 0, line: name + ' descansou e recuperou forças.' }
}

function resolveActivities(state: IslandState): IslandState {
  const people = { ...state.people }
  const log = [...state.log]
  const event = currentEvent(state).effect
  let shelter = state.shelter
  let progress = state.progress
  for (const id of living(state)) {
    const choice = activities.find((activity) => activity.value === state.activities[id]) ?? activities[5]
    const result = applyActivity(state, id, choice, event)
    people[id] = result.survivor
    shelter += result.shelter
    progress += result.progress
    log.push(result.line)
  }
  return { ...state, phase: 'market', shelter: clamp(shelter, 8), people, progress, log }
}

function objectiveMet(person: Survivor): boolean {
  switch (person.objective) {
    case 'cartografo': return person.explored >= 2
    case 'estoquista': return Math.max(person.supplies.food, person.supplies.water) >= 3
    case 'parceiro': return Boolean(person.ally) && person.trades >= 1
    case 'abrigo': return person.reinforced >= 2
    case 'coletor': return person.inventory.length >= 2
    case 'pronto': return person.health >= 8 && person.energy >= 5
  }
}

function shareWithAllies(state: IslandState, people: Record<string, Survivor>, log: string[]) {
  for (const id of living(state)) {
    const receiver = people[id]
    if (!receiver.ally) continue
    const donorId = receiver.ally
    const donor = people[donorId]
    if (!donor.health) continue
    const shared = (['food', 'water'] as const).find((resource) => receiver.supplies[resource] === 0 && donor.supplies[resource] > 1)
    if (!shared) continue
    people[id] = { ...receiver, supplies: { ...receiver.supplies, [shared]: 1 } }
    people[donorId] = { ...donor, supplies: { ...donor.supplies, [shared]: donor.supplies[shared] - 1 } }
    log.push(nameOf(state, donorId) + ' dividiu ' + resourceNames[shared].toLowerCase() + ' com seu aliado ' + nameOf(state, id) + '.')
  }
}

function resolveNight(state: IslandState): IslandState {
  const people = { ...state.people }
  const log = [...state.log]
  const points: Record<string, number> = {}
  const weather = currentEvent(state).effect
  const shelter = clamp(state.shelter + (weather.shelter ?? 0), 8)
  const protection = shelter + (state.plan === 'shelter' ? 2 : 0)
  const participants = living(state)
  shareWithAllies(state, people, log)
  for (const id of participants) {
    const person = people[id]
    const withoutFood = person.supplies.food === 0
    const withoutWater = person.supplies.water === 0
    const foodPenalty = withoutFood ? 2 : 0
    const waterPenalty = withoutWater ? 3 : 0
    const nightEffect = weather.health ?? 0
    const weatherDamage = Math.min(0, nightEffect + Math.floor(protection / 2))
    const health = clamp(person.health - foodPenalty - waterPenalty + weatherDamage + Math.max(0, nightEffect), 10)
    const gain = (withoutFood || withoutWater ? 0 : 1) + Number(protection >= 4) + (weather.energy ?? 0) - Number(state.harsh)
    people[id] = {
      ...person,
      health,
      energy: clamp(person.energy + gain, 10),
      supplies: { ...person.supplies, food: clamp(person.supplies.food - 1, 12), water: clamp(person.supplies.water - 1, 12) },
    }
    points[id] = health > 0 ? 10 : 0
    if (health === 0) log.push(nameOf(state, id) + ' chegou a 0 de vida e agora acompanha a partida.')
    else if (withoutFood || withoutWater) log.push(nameOf(state, id) + ' perdeu ' + (foodPenalty + waterPenalty) + ' de vida por falta de provisões.')
  }
  const survivors = participants.filter((id) => people[id].health > 0)
  const rescued = survivors.length > 0 && state.progress >= state.rescueTarget && (state.round >= 2 || state.rounds === 1)
  const complete = state.round >= state.rounds || survivors.length === 0 || rescued
  if (complete) {
    survivors.forEach((id) => {
      const person = people[id]
      if (objectiveMet(person)) points[id] += 15
      if (rescued) points[id] += 10
    })
  }
  if (rescued) log.push('A trilha está sinalizada. O resgate encontrou o grupo!')
  if (survivors.length === 0) log.push('A ilha venceu: ninguém sobreviveu à noite.')
  if (complete && !rescued && survivors.length > 0) log.push('O último dia terminou. Sobreviventes: ' + survivors.length + '.')
  return {
    ...state,
    people,
    phase: 'reveal',
    complete,
    rescued,
    shelter,
    scores: addScores(state.scores, points),
    offers: {},
    requests: {},
    log,
  }
}

function tradeTerms(state: IslandState) {
  const effect = currentEvent(state).effect.trade ?? 0
  return { cost: 1 + Math.max(0, -effect), packet: 1 + Math.max(0, effect) }
}

function restockTrades(state: IslandState, trade: Trade): IslandState {
  const giver = state.people[trade.from]
  const recipient = state.people[trade.to]
  const { cost, packet } = tradeTerms(state)
  const people = {
    ...state.people,
    [trade.from]: {
      ...giver,
      trades: giver.trades + 1,
      supplies: {
        ...giver.supplies,
        [trade.offered]: giver.supplies[trade.offered] - cost,
        [trade.requested]: clamp(giver.supplies[trade.requested] + packet, 12),
      },
    },
    [trade.to]: {
      ...recipient,
      trades: recipient.trades + 1,
      supplies: {
        ...recipient.supplies,
        [trade.offered]: clamp(recipient.supplies[trade.offered] + packet, 12),
        [trade.requested]: recipient.supplies[trade.requested] - cost,
      },
    },
  }
  const traded = [...state.traded, trade.from, trade.to]
  return {
    ...state,
    people,
    traded,
    offers: Object.fromEntries(Object.entries(state.offers).filter(([, offer]) => !traded.includes(offer.from) && !traded.includes(offer.to))),
    tradeDrafts: Object.fromEntries(Object.entries(state.tradeDrafts).filter(([from, to]) => !traded.includes(from) && !traded.includes(to))),
    log: [...state.log, nameOf(state, trade.from) + ' trocou ' + resourceNames[trade.offered].toLowerCase() + ' por ' + resourceNames[trade.requested].toLowerCase() + ' com ' + nameOf(state, trade.to) + '.'],
  }
}

function availableTargets(state: IslandState, playerId: string): string[] {
  return living(state).filter((id) => id !== playerId && !state.ready.includes(id))
}

function tradeOptions(state: IslandState, id: string, target: string) {
  if (state.traded.includes(id) || state.traded.includes(target)) return []
  const sender = state.people[id]
  const recipient = state.people[target]
  const { cost, packet } = tradeTerms(state)
  const offered = resources.filter((resource) => sender.supplies[resource] >= cost)
  const asked = resources.filter((resource) => recipient.supplies[resource] >= cost)
  return offered.flatMap((give) => asked.filter((get) => get !== give).map((get) => ({
    value: give + '/' + get,
    label: 'Dar ' + cost + ' ' + resourceNames[give].toLowerCase() + ' e receber ' + packet + ' ' + resourceNames[get].toLowerCase(),
  })))
}

function offersTo(state: IslandState, id: string): Trade[] {
  return Object.values(state.offers).filter((offer) => offer.to === id)
}

function marketActions(state: IslandState, id: string): ViewAction[] {
  const person = state.people[id]
  const targets = availableTargets(state, id)
  const options = targets.map((value) => ({ value, label: nameOf(state, value) }))
  const draft = state.tradeDrafts[id]
  const { cost, packet } = tradeTerms(state)
  const actions: ViewAction[] = []
  if (draft && targets.includes(draft)) {
    actions.push({
      kind: 'choice',
      id: 'offer',
      label: 'Troca com ' + nameOf(state, draft),
      options: tradeOptions(state, id, draft),
    })
    actions.push({ kind: 'button', id: 'cancel-draft', label: 'Cancelar proposta' })
  } else if (!state.offers[id]) {
    const available = options.filter(({ value }) => tradeOptions(state, id, value).length)
    if (available.length) actions.push({ kind: 'choice', id: 'target', label: 'Negociar com', options: available })
  } else {
    actions.push({ kind: 'button', id: 'cancel-offer', label: 'Retirar proposta de troca' })
  }
  offersTo(state, id).forEach((offer) => {
    actions.push({
      id: 'trade-response',
      kind: 'choice',
      label: nameOf(state, offer.from) + ' propôs uma troca. Entregue ' + cost + ' de ' + resourceNames[offer.requested].toLowerCase() + ' e receba ' + packet + ' de ' + resourceNames[offer.offered].toLowerCase() + '.',
      options: [
        { label: 'Aceitar troca', value: 'accept/' + offer.from },
        { label: 'Recusar troca', value: 'decline/' + offer.from },
      ],
    })
  })
  if (!person.ally) {
    const candidates = options.filter(({ value }) => !state.people[value].ally)
    if (candidates.length && !state.requests[id]) actions.push({ kind: 'choice', id: 'ally', label: 'Propor aliança', options: candidates })
    Object.entries(state.requests).filter(([, to]) => to === id).forEach(([from]) => {
      actions.push({
        id: 'ally-response',
        kind: 'choice',
        label: nameOf(state, from) + ' propôs uma aliança',
        options: [{ label: 'Aceitar aliança', value: 'accept/' + from }, { label: 'Recusar aliança', value: 'decline/' + from }],
      })
    })
  }
  actions.push({ id: 'ready', label: 'Encerrar minhas negociações', kind: 'button' })
  return actions
}

function eventEffects(event: IslandEffects): string {
  const names: Record<keyof IslandEffects, string> = {
    health: 'vida', energy: 'energia', food: 'comida', water: 'água',
    wood: 'madeira', exploration: 'exploração', shelter: 'abrigo', trade: 'qualidade das trocas',
  }
  return Object.entries(event).map(([key, effect]) => (effect > 0 ? '+' : '−') + Math.abs(effect) + ' ' + names[key as keyof IslandEffects]).join(' · ')
}

function view(state: IslandState, id: string): GameView {
  const person = state.people[id]
  const event = currentEvent(state)
  const participants = living(state)
  const objective = objectives.find((item) => item.id === person?.objective)
  const entries = state.players.map((player) => {
    const other = state.people[player.id]
    return {
      label: player.name,
      value: other.health
        ? other.health + '/10 vida · ' + other.energy + '/10 energia' + (other.ally ? ' · Aliança com ' + nameOf(state, other.ally) : '')
        : 'Observando',
      playerId: player.id,
    }
  })
  const notes = [
    'Abrigo ' + state.shelter + '/8 · Rota do resgate ' + Math.min(state.progress, state.rescueTarget) + '/' + state.rescueTarget,
    event.name + ': ' + event.detail,
    eventEffects(event.effect),
  ]
  const secret = person && objective ? [
    'OBJETIVO SECRETO · ' + objective.label,
    objective.detail + (state.complete && person.health > 0 && objectiveMet(person) ? ' Concluído (+15 pontos).' : ''),
    'Seu estoque: ' + resources.map((item) => person.supplies[item] + ' ' + resourceNames[item].toLowerCase()).join(' · '),
    'Inventário: ' + (person.inventory.length ? person.inventory.join(', ') : 'vazio'),
  ].join('\n') : undefined

  if (state.phase === 'reveal') {
    const title = state.rescued ? 'Resgate à vista!' : state.complete ? (participants.length ? 'Fim da expedição' : 'A ilha venceu') : 'A noite passou'
    return {
      title,
      description: participants.length + ' de ' + state.players.length + ' sobreviventes',
      notes: [...notes, ...state.log],
      secret,
      entries,
      result: true,
      actions: state.complete ? [] : [{ id: 'continue', label: 'Amanhecer', kind: 'button' }],
    }
  }

  const base = { notes, secret, entries, timeLimit: state.seconds }
  if (!person?.health) return { ...base, title: 'Modo espectador', description: 'Você acompanha as decisões do grupo até o fim da expedição.' }
  if (state.phase === 'council') {
    const voted = state.votes[id]
    return {
      ...base,
      title: 'Conselho da ilha',
      description: voted ? 'Seu voto foi registrado. Aguardando o grupo.' : 'Escolha a estratégia que a equipe seguirá neste dia.',
      notes: [...notes, ...plans.map((plan) => plan.label + ': ' + plan.detail)],
      actions: voted ? [] : [{ id: 'vote', label: 'Qual será a prioridade?', kind: 'choice', options: [...plans] }],
    }
  }
  if (state.phase === 'expedition') {
    const chosen = state.activities[id]
    const available = activities.filter((activity) => person.energy >= activity.cost && (activity.value !== 'reinforce' || person.supplies.wood > 0))
    return {
      ...base,
      title: 'Dia de expedição',
      description: chosen ? 'Ação registrada. Aguardando os outros sobreviventes.' : 'Cada pessoa pode realizar uma atividade. Coordenem tarefas e acompanhem o estoque.',
      notes: [...notes, ...state.log],
      actions: chosen ? [] : [{ kind: 'choice', id: 'activity', label: 'Sua atividade', options: available }],
    }
  }

  const ready = state.ready.includes(id)
  const proposed = state.offers[id]
  const marketNotes = [...notes]
  if (proposed) marketNotes.push('Proposta enviada a ' + nameOf(state, proposed.to) + '.')
  if (state.requests[id]) marketNotes.push('Aliança proposta a ' + nameOf(state, state.requests[id]) + '.')
  return {
    ...base,
    title: 'Hora de negociar',
    description: ready ? 'Você encerrou suas negociações. Aguardando o grupo.' : 'Troquem provisões e façam alianças antes de passar a noite.',
    notes: marketNotes,
    actions: ready ? [] : marketActions(state, id),
  }
}

function parseResponse(value: string): { decision: 'accept' | 'decline'; from: string } | undefined {
  const separator = value.indexOf('/')
  const decision = value.slice(0, separator)
  const from = value.slice(separator + 1)
  if (separator < 0 || (decision !== 'accept' && decision !== 'decline')) return
  return { decision, from }
}

function respondToTrade(state: IslandState, id: string, value: string): IslandState {
  const response = parseResponse(value)
  if (!response) return state
  const offer = state.offers[response.from]
  if (!offer || offer.to !== id) return state
  if (response.decision === 'decline') return { ...state, offers: without(state.offers, offer.from) }
  if (!tradeOptions(state, offer.from, id).some((option) => option.value === offer.offered + '/' + offer.requested)) return state
  return restockTrades(state, offer)
}

function respondToAlly(state: IslandState, id: string, value: string): IslandState {
  const response = parseResponse(value)
  if (!response || state.requests[response.from] !== id) return state
  const from = response.from
  if (response.decision === 'decline') return { ...state, requests: without(state.requests, from) }
  const sender = state.people[from]
  const receiver = state.people[id]
  if (sender.ally || receiver.ally) return state
  const people = { ...state.people, [from]: { ...sender, ally: id }, [id]: { ...receiver, ally: from } }
  const requests = Object.fromEntries(Object.entries(state.requests).filter(([sender, receiver]) => !people[sender].ally && !people[receiver].ally))
  const log = [...state.log, nameOf(state, from) + ' e ' + nameOf(state, id) + ' formaram uma aliança.']
  return { ...state, requests, people, log }
}

function marketAction(state: IslandState, action: GameAction): IslandState {
  const id = action.playerId
  if (state.ready.includes(id)) return state
  if (action.id === 'ready') {
    const ready = [...state.ready, id]
    const offers = Object.fromEntries(Object.entries(state.offers).filter(([, offer]) => offer.from !== id && offer.to !== id))
    const requests = Object.fromEntries(Object.entries(state.requests).filter(([from, to]) => from !== id && to !== id))
    const tradeDrafts = Object.fromEntries(Object.entries(state.tradeDrafts).filter(([from, to]) => from !== id && to !== id))
    const next = { ...state, ready, offers, requests, tradeDrafts }
    return ready.length === living(state).length ? resolveNight(next) : next
  }
  if (action.id === 'cancel-draft' && state.tradeDrafts[id]) return { ...state, tradeDrafts: without(state.tradeDrafts, id) }
  if (action.id === 'cancel-offer' && state.offers[id]) return { ...state, offers: without(state.offers, id) }
  if (typeof action.value !== 'string') return state
  const value = action.value
  const targets = availableTargets(state, id)
  if (action.id === 'target' && targets.includes(value) && !state.offers[id] && tradeOptions(state, id, value).length) {
    return { ...state, tradeDrafts: { ...state.tradeDrafts, [id]: value } }
  }
  if (action.id === 'offer') {
    const target = state.tradeDrafts[id]
    if (!target || !targets.includes(target) || state.offers[id] || !tradeOptions(state, id, target).some((option) => option.value === value)) return state
    const [offered, requested] = value.split('/') as [Resource, Resource]
    const offers = { ...state.offers, [id]: { from: id, to: target, offered, requested } }
    return { ...state, offers, tradeDrafts: without(state.tradeDrafts, id) }
  }
  if (action.id === 'trade-response') return respondToTrade(state, id, value)
  if (action.id === 'ally' && targets.includes(value) && !state.people[id].ally && !state.people[value].ally && !state.requests[id]) {
    if (state.requests[value] === id) return respondToAlly(state, id, 'accept/' + value)
    return { ...state, requests: { ...state.requests, [id]: value } }
  }
  if (action.id === 'ally-response') return respondToAlly(state, id, value)
  return state
}

function act(state: IslandState, action: GameAction): IslandState {
  const id = action.playerId
  if (state.complete || !state.people[id]) return state
  if (state.phase === 'reveal') {
    if (action.id !== 'continue') return state
    return {
      ...state,
      phase: 'council',
      round: state.round + 1,
      plan: undefined,
      votes: {},
      activities: {},
      offers: {},
      tradeDrafts: {},
      requests: {},
      ready: [],
      traded: [],
      log: [],
    }
  }
  if (action.id === 'timeout' && id === state.players[0]?.id) {
    if (state.phase === 'council') return choosePlan(state)
    if (state.phase === 'expedition') return resolveActivities(state)
    return resolveNight(state)
  }
  const person = state.people[id]
  if (!person.health) return state
  const active = living(state)
  if (state.phase === 'council') {
    if (action.id !== 'vote' || state.votes[id]) return state
    const choice = plans.find((item) => item.value === action.value)
    if (!choice) return state
    const votes = { ...state.votes, [id]: choice.value }
    const next = { ...state, votes }
    return Object.keys(votes).length === active.length ? choosePlan(next) : next
  }
  if (state.phase === 'expedition') {
    if (action.id !== 'activity' || state.activities[id]) return state
    const activity = activities.find((item) => item.value === action.value)
    if (!activity || activity.cost > person.energy || (activity.value === 'reinforce' && person.supplies.wood === 0)) return state
    const selected = { ...state.activities, [id]: activity.value }
    const next = { ...state, activities: selected }
    return Object.keys(selected).length === active.length ? resolveActivities(next) : next
  }
  return marketAction(state, action)
}

export const game: GameModule<IslandState> = {
  id: 'survival-island',
  title: 'Ilha dos sobreviventes',
  description: 'Explore a costa, negocie provisões e mantenha o grupo vivo até o resgate.',
  minPlayers: 4,
  category: 'Estratégia',
  duration: '15–25 min',
  color: '#55D8A7',
  categories: moods.map((mood) => mood.label),
  settings: [{ id: 'harsh', label: 'Noites mais rigorosas', type: 'toggle', defaultValue: false }],
  rules: [
    'Vote na prioridade do acampamento. Em seguida, cada sobrevivente escolhe uma atividade.',
    'Negocie recursos com o grupo. Cada pessoa pode confirmar uma troca por dia.',
    'Forme uma aliança. À noite, aliados dividem o que sobra quando alguém fica sem provisões.',
    'Comida e água são consumidas toda noite. O abrigo reduz alguns efeitos do clima.',
    'Explorações ajudam a abrir uma rota de resgate. Ao chegar a zero de vida você passa a assistir.',
    'Cada noite sobrevivida rende 10 pontos. O objetivo secreto vale 15 e o resgate, 10.',
  ],
  initial,
  view,
  act,
}

export default game
