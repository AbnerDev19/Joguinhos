import {
  addScores,
  createScores,
  shuffle,
  type GameModule,
  type GameState,
  type GameView,
} from '../core'

type Role = 'killer' | 'doctor' | 'detective' | 'citizen'
type Winner = 'city' | 'killers' | 'draw'

interface CityState extends GameState {
  phase: 'night' | 'day' | 'vote' | 'result'
  totalRounds: number
  seconds: number
  seed: number
  roles: Record<string, Role>
  alive: string[]
  day: number
  news: string
  nightActions: Record<string, string>
  ballots: Record<string, string>
  investigations: Record<string, boolean>
  winner: Winner | null
  roundPoints: Record<string, number>
}

const abstain = 'abstain'

const roleNames: Record<Role, string> = {
  killer: 'Assassino', doctor: 'Médico', detective: 'Detetive', citizen: 'Cidadão',
}

const roleInstructions: Record<Role, string> = {
  killer: 'Escolha alguém para eliminar durante a noite. A equipe vence quando é tão numerosa quanto o restante da cidade.',
  doctor: 'Escolha alguém para proteger durante a noite. Você pode se proteger.',
  detective: 'Investigue alguém durante a noite. O resultado aparece somente para você.',
  citizen: 'Discuta durante o dia e participe da votação da cidade.',
}

function nameOf(state: CityState, playerId: string) {
  return state.players.find(player => player.id === playerId)?.name ?? ''
}

function startCityRound(state: CityState): CityState {
  const order = shuffle(state.players, state.seed + state.round * 31337)
  const killerCount = order.length >= 8 ? 2 : 1
  const roles = Object.fromEntries(order.map(({ id }, index): [string, Role] => {
    let role: Role = 'citizen'
    if (index < killerCount) role = 'killer'
    if (index === killerCount) role = 'doctor'
    if (index === killerCount + 1) role = 'detective'
    return [id, role]
  }))

  return {
    ...state,
    phase: 'night',
    roles,
    alive: state.players.map(player => player.id),
    day: 1,
    news: '',
    nightActions: {},
    ballots: {},
    investigations: {},
    winner: null,
    roundPoints: {},
  }
}

function topChoice(votes: string[]) {
  const tally = new Map<string, number>()
  for (const vote of votes) {
    if (vote !== abstain) tally.set(vote, (tally.get(vote) ?? 0) + 1)
  }
  const ordered = [...tally].sort((a, b) => b[1] - a[1])
  const [first, second] = ordered
  const tied = Boolean(first && second && first[1] === second[1])
  return { id: tied ? undefined : first?.[0], tied }
}

function winnerOf(state: CityState): Winner | null {
  const killers = state.alive.filter(id => state.roles[id] === 'killer').length
  if (!killers) return 'city'
  if (killers >= state.alive.length - killers) return 'killers'
  return null
}

function crownWinner(state: CityState, winner: Winner): CityState {
  const roundPoints = Object.fromEntries(state.players.map(player => {
    const winningRole = winner !== 'draw' && (state.roles[player.id] === 'killer') === (winner === 'killers')
    return [player.id, winningRole ? 100 : 0]
  }))
  return {
    ...state,
    winner,
    phase: 'result',
    complete: state.round >= state.totalRounds,
    scores: addScores(state.scores, roundPoints),
    roundPoints,
  }
}

function resolveNight(state: CityState): CityState {
  const killers = state.alive.filter(id => state.roles[id] === 'killer')
  const doctor = state.alive.find(id => state.roles[id] === 'doctor')
  const detective = state.alive.find(id => state.roles[id] === 'detective')
  const { id: target } = topChoice(killers.flatMap(id => state.nightActions[id] ? [state.nightActions[id]] : []))
  const protectedPlayer = doctor ? state.nightActions[doctor] : undefined
  const investigatedPlayer = detective ? state.nightActions[detective] : undefined
  const investigations = investigatedPlayer
    ? { ...state.investigations, [investigatedPlayer]: state.roles[investigatedPlayer] === 'killer' }
    : state.investigations
  const eliminated = target && target !== protectedPlayer ? target : undefined
  const alive = state.alive.filter(id => id !== eliminated)
  const news = eliminated ? `${nameOf(state, eliminated)} saiu da cidade durante a noite.` : 'A cidade amanheceu sem eliminações.'
  const next: CityState = { ...state, phase: 'day', alive, news, investigations, nightActions: {} }
  const winner = winnerOf(next)
  return winner ? crownWinner(next, winner) : next
}

function resolveVote(state: CityState): CityState {
  const { id: eliminated, tied } = topChoice(Object.values(state.ballots))
  const alive = state.alive.filter(id => id !== eliminated)
  const news = eliminated ? `${nameOf(state, eliminated)} saiu da cidade após a votação.`
    : tied ? 'A votação empatou e ninguém foi eliminado.' : 'A cidade se absteve e ninguém foi eliminado.'
  const next = { ...state, alive, news, ballots: {} }
  const winner = winnerOf(next)
  if (winner) return crownWinner(next, winner)
  if (state.day >= state.players.length * 2) return crownWinner(next, 'draw')
  return { ...next, phase: 'night', day: state.day + 1 }
}

function nightOptions(state: CityState, playerId: string) {
  const role = state.roles[playerId]
  return state.players.filter(player => state.alive.includes(player.id) && (
    role === 'doctor' || (player.id !== playerId && (role !== 'killer' || state.roles[player.id] !== 'killer'))
  )).map(player => ({ label: player.name, value: player.id }))
}

function cityView(state: CityState, playerId: string): GameView {
  const role = Object.hasOwn(state.roles, playerId) ? state.roles[playerId] : undefined
  const isAlive = state.alive.includes(playerId)
  const entries = state.players.map(player => ({
    label: player.name,
    value: state.alive.includes(player.id) ? 'Na cidade' : 'Eliminado',
    playerId: player.id,
  }))
  const privateNotes = role ? [roleNames[role], isAlive ? roleInstructions[role] : 'Você está assistindo como espectador.'] : []
  if (role === 'killer' && isAlive) {
    const partners = state.alive.filter(id => id !== playerId && state.roles[id] === 'killer')
    if (partners.length) privateNotes.push(`Sua equipe: ${partners.map(id => nameOf(state, id)).join(', ')}.`)
  }
  if (role === 'detective') {
    const findings = Object.entries(state.investigations).map(([id, isKiller]) => `${nameOf(state, id)}: ${isKiller ? 'assassino' : 'não é assassino'}.`)
    if (findings.length) privateNotes.push(`Investigações: ${findings.join(' ')}`)
  }
  const secret = privateNotes.length ? privateNotes.join(' · ') : undefined

  switch (state.phase) {
    case 'night': {
      const submitted = state.nightActions[playerId] !== undefined
      const canAct = isAlive && role !== 'citizen' && !submitted
      const label = role === 'killer' ? 'Escolher alvo' : role === 'doctor' ? 'Proteger jogador' : 'Investigar jogador'
      return {
        title: `Noite ${state.day}`,
        description: state.news || 'As luzes se apagam. Assassinos, médico e detetive agem em segredo.',
        secret,
        entries,
        notes: submitted ? ['Sua ação foi registrada.'] : undefined,
        timeLimit: state.seconds,
        actions: canAct ? [{ id: 'night-action', kind: 'choice', label, options: nightOptions(state, playerId) }] : [],
      }
    }
    case 'day':
      return {
        title: `Dia ${state.day} · Debate`,
        description: `${state.news} Quem você acha que está por trás das eliminações?`,
        secret,
        entries,
        timeLimit: state.seconds,
        actions: isAlive ? [{ id: 'begin-vote', kind: 'button', label: 'Abrir votação' }] : [],
      }
    case 'vote': {
      const submitted = state.ballots[playerId] !== undefined
      return {
        title: `Dia ${state.day} · Votação`,
        description: isAlive ? (submitted ? 'Voto registrado. Aguarde a decisão da cidade.' : 'Escolha quem deve sair da cidade ou se abstenha.') : 'Acompanhe a votação da cidade.',
        secret,
        timeLimit: state.seconds,
        notes: [`${Object.keys(state.ballots).length} de ${state.alive.length} votos registrados`],
        actions: !isAlive || submitted ? [] : [{
          id: 'vote', kind: 'choice', label: 'Registrar voto',
          options: [...state.players.filter(player => player.id !== playerId && state.alive.includes(player.id)).map(player => ({ label: player.name, value: player.id })), { label: 'Abster-se', value: abstain }],
        }],
      }
    }
    case 'result':
      return {
        title: state.winner === 'city' ? 'A cidade venceu' : state.winner === 'killers' ? 'Os assassinos venceram' : 'A cidade empatou',
        description: state.winner === 'draw' ? 'A rodada chegou ao limite de dias.' : state.news,
        entries: state.players.map(player => ({
          label: player.name, playerId: player.id, value: `${roleNames[state.roles[player.id]]} · +${state.roundPoints[player.id] ?? 0} pts`,
        })),
        result: true,
        actions: state.complete || !role ? [] : [{ id: 'next', kind: 'button', label: 'Próxima rodada' }],
      }
  }
}

export const game: GameModule<CityState> = {
  id: 'sleeping-city',
  title: 'Cidade Dorme',
  description: 'A noite esconde os papéis. Ao amanhecer, a cidade decide em quem confiar.',
  category: 'Dedução',
  duration: '15–25 min',
  color: '#9FCDF8',
  minPlayers: 5,
  rules: [
    'Os papéis são sorteados em segredo. Com oito ou mais pessoas, dois assassinos recebem o mesmo objetivo.',
    'À noite, os assassinos escolhem um alvo, o médico protege uma pessoa e o detetive investiga alguém em segredo.',
    'De dia, os jogadores na cidade discutem e votam. Uma votação empatada não elimina ninguém.',
    'Quem sai da cidade acompanha as fases seguintes como espectador.',
    'A cidade vence ao eliminar todos os assassinos. Os assassinos vencem ao alcançar a paridade numérica com a cidade.',
    'Cada integrante da equipe vencedora ganha 100 pontos. O limite de dias é o dobro do número de jogadores. Se ninguém vencer até lá, a rodada termina empatada.',
  ],
  initial(ctx) {
    return startCityRound({
      phase: 'night', round: 1, players: ctx.players, scores: createScores(ctx.players), complete: false,
      totalRounds: Math.max(1, Math.trunc(ctx.rounds)), seconds: ctx.seconds, seed: ctx.seed,
      roles: {}, alive: [], day: 1, news: '', nightActions: {}, ballots: {}, investigations: {}, winner: null, roundPoints: {},
    })
  },
  view: cityView,
  act(state, { id, playerId, value }) {
    if (state.complete || !Object.hasOwn(state.roles, playerId)) return state
    const role = state.roles[playerId]
    const isAlive = state.alive.includes(playerId)

    switch (state.phase) {
      case 'night': {
        if (id === 'timeout') return resolveNight(state)
        if (!isAlive || role === 'citizen' || id !== 'night-action' || state.nightActions[playerId] !== undefined ||
          typeof value !== 'string' || !nightOptions(state, playerId).some(option => option.value === value)) return state
        const nightActions = { ...state.nightActions, [playerId]: value }
        const night = { ...state, nightActions }
        return state.alive.every(player => state.roles[player] === 'citizen' || nightActions[player] !== undefined) ? resolveNight(night) : night
      }
      case 'day':
        return id === 'timeout' || (isAlive && id === 'begin-vote') ? { ...state, phase: 'vote' } : state
      case 'vote': {
        if (id === 'timeout') return resolveVote(state)
        if (!isAlive || id !== 'vote' || state.ballots[playerId] !== undefined || typeof value !== 'string' ||
          (value !== abstain && (value === playerId || !state.alive.includes(value)))) return state
        const ballots = { ...state.ballots, [playerId]: value }
        const voting = { ...state, ballots }
        return state.alive.every(player => ballots[player] !== undefined) ? resolveVote(voting) : voting
      }
      case 'result':
        return id === 'next' ? startCityRound({ ...state, round: state.round + 1 }) : state
    }
  },
}

export default game
