import {
  addScores,
  createScores,
  normalize,
  shuffle,
  type GameModule,
  type GameState,
  type GameView,
} from '../core'
import { impostorCategories, wordsIn } from './words'

interface ImpostorState extends GameState {
  phase: 'reveal' | 'clues' | 'discussion' | 'vote' | 'guess' | 'result'
  totalRounds: number
  seconds: number
  seed: number
  count: number
  debateStarter?: number
  words: string[]
  word: string
  impostors: string[]
  seen?: string[]
  clues?: Record<string, string>
  ballots: Record<string, string[]>
  accused: string[]
  guesses: Record<string, string>
  votes: Record<string, number>
  tied: boolean
  impostorsWon: boolean
  roundPoints: Record<string, number>
}

function startRound(state: ImpostorState): ImpostorState {
  const participants = shuffle(state.players, state.seed + state.round * 104729)
  return {
    ...state,
    phase: 'reveal',
    word: state.words[(state.round - 1) % state.words.length],
    impostors: participants.slice(0, state.count).map(player => player.id),
    seen: [],
    clues: undefined,
    ballots: {},
    accused: [],
    guesses: {},
    votes: {},
    tied: false,
    impostorsWon: false,
    roundPoints: {},
  }
}

function wordWasGuessed(state: ImpostorState): boolean {
  return Object.values(state.guesses).some(guess => normalize(guess) === normalize(state.word))
}

function resolveRound(state: ImpostorState): ImpostorState {
  const impostorsWon = wordWasGuessed(state) || state.impostors.some(id => !state.accused.includes(id))
  const roundPoints = Object.fromEntries(state.players.map(player => {
    const belongsToWinningTeam = state.impostors.includes(player.id) === impostorsWon
    return [player.id, belongsToWinningTeam ? 100 : 0]
  }))

  return {
    ...state,
    phase: 'result',
    complete: state.round >= state.totalRounds,
    scores: addScores(state.scores, roundPoints),
    roundPoints,
    impostorsWon,
  }
}

function finishVote(state: ImpostorState): ImpostorState {
  const votes = createScores(state.players)
  for (const ballot of Object.values(state.ballots)) {
    for (const id of ballot) votes[id] += 1
  }

  const ranking = Object.entries(votes).filter(([, count]) => count > 0).sort((left, right) => right[1] - left[1])
  const cutoff = ranking[state.count - 1]?.[1]
  const tied = cutoff !== undefined && cutoff === ranking[state.count]?.[1]
  const accused = (tied ? ranking.filter(([, count]) => count > cutoff) : ranking.slice(0, state.count)).map(([id]) => id)
  const voted = { ...state, accused, votes, tied }
  return accused.some(id => state.impostors.includes(id)) ? { ...voted, phase: 'guess' } : resolveRound(voted)
}

function gameView(state: ImpostorState, playerId: string): GameView {
  const knownPlayer = state.players.some(player => player.id === playerId)
  const privateRole = state.impostors.includes(playerId) ? 'Impostor' : `Palavra secreta: ${state.word}`
  const secret = knownPlayer ? privateRole : undefined
  switch (state.phase) {
    case 'clues':
    case 'reveal': {
      const seen = state.seen ?? Object.keys(state.clues ?? {})
      const alreadySeen = seen.includes(playerId)
      return {
        title: 'Veja sua palavra',
        description: alreadySeen ? 'Passe o aparelho para a próxima pessoa.' : 'Veja sua palavra ou seu papel em segredo.',
        secret: alreadySeen ? undefined : secret,
        notes: [`${seen.length} de ${state.players.length} jogadores já viram`],
        actions: knownPlayer && !alreadySeen ? [{ id: 'seen', kind: 'button', label: 'Já vi' }] : [],
      }
    }
    case 'discussion': {
      const drawn = shuffle(state.players, state.seed ^ (state.round * 2654435761))[0]
      const starter = state.debateStarter ?? state.players.findIndex(player => player.id === drawn?.id)
      const order = [...state.players.slice(starter), ...state.players.slice(0, starter)]
      return {
        title: 'Hora de discutir',
        description: `${order[0].name} começa. Sigam a ordem de fala e conversem sem revelar a palavra.`,
        entries: order.map((player, index) => ({ label: `${index + 1}º a falar`, value: player.name, playerId: player.id })),
        timeLimit: state.seconds,
        actions: knownPlayer ? [{ id: 'begin-vote', kind: 'button', label: 'Abrir votação' }] : [],
      }
    }
    case 'vote': {
      const votedFor = state.ballots[playerId] ?? []
      const submitted = votedFor.length >= state.count
      return {
        title: 'Quem é impostor?',
        description: submitted ? 'Seu voto foi registrado.' : `Vote em ${state.count === 1 ? 'uma pessoa' : `${state.count} pessoas diferentes`}.`,
        notes: [`${votedFor.length} de ${state.count} dos seus votos registrados`],
        timeLimit: state.seconds,
        actions: submitted || !knownPlayer ? [] : [{
          id: 'vote',
          kind: 'choice',
          label: 'Registrar voto',
          options: state.players.filter(player => player.id !== playerId && !votedFor.includes(player.id))
            .map(player => ({ label: player.name, value: player.id })),
        }],
      }
    }
    case 'guess': {
      const eligible = state.accused.includes(playerId) && state.impostors.includes(playerId)
      const hasGuessed = state.guesses[playerId] !== undefined
      return {
        title: 'Última chance',
        description: eligible
          ? (hasGuessed ? 'Seu palpite foi registrado.' : 'Acerte a palavra secreta para garantir a vitória dos impostores.')
          : 'Os impostores identificados podem tentar adivinhar a palavra secreta.',
        timeLimit: state.seconds,
        actions: eligible && !hasGuessed ? [{ id: 'guess', kind: 'text', label: 'Enviar palpite', placeholder: 'Qual é a palavra?' }] : [],
      }
    }
    case 'result': {
      const notes = []
      if (state.tied) notes.push('A votação empatou na última posição e os nomes empatados ficaram de fora da acusação.')
      if (wordWasGuessed(state)) notes.push('Um impostor acertou a palavra no último palpite.')
      else if (state.impostorsWon) notes.push('Pelo menos um impostor escapou da acusação.')
      return {
        title: state.impostorsWon ? 'Vitória dos impostores' : 'Vitória dos investigadores',
        description: `A palavra secreta era ${state.word}.`,
        notes,
        entries: state.players.map(player => {
          const role = state.impostors.includes(player.id) ? 'Impostor' : 'Investigador'
          const votes = state.votes[player.id] ?? 0
          return {
            label: player.name,
            playerId: player.id,
            value: `${role} · ${votes} ${votes === 1 ? 'voto' : 'votos'} · +${state.roundPoints[player.id] ?? 0} pts`,
          }
        }),
        result: true,
        actions: state.complete || !knownPlayer ? [] : [{ id: 'next', kind: 'button', label: 'Próxima rodada' }],
      }
    }
  }
}

export function maxImpostors(playerCount: number): number {
  return Math.max(1, Math.min(4, Math.floor((playerCount - 1) / 2)))
}

export const game: GameModule<ImpostorState> = {
  id: 'impostor',
  title: 'O Impostor',
  description: 'Veja sua palavra secreta e descubra quem está improvisando.',
  category: 'Dedução',
  duration: '8–15 min',
  color: '#5CE6BA',
  minPlayers: 3,
  categories: impostorCategories,
  settings: [{ id: 'impostors', label: 'Quantidade de impostores', type: 'number', min: 1, max: 4, defaultValue: 1 }],
  rules: [
    'Os investigadores recebem uma palavra secreta. Os impostores precisam descobrir qual é.',
    'Cada pessoa vê seu papel em segredo. Conversem em voz alta e votem em tantos suspeitos quanto o número de impostores.',
    'As pessoas com mais votos são acusadas. Empates que passam do limite de suspeitos deixam as pessoas empatadas de fora.',
    'Um impostor acusado pode tentar adivinhar a palavra. Basta que um sobreviva à votação ou acerte a palavra para a equipe vencer.',
    'Cada integrante da equipe vencedora ganha 100 pontos.',
  ],
  initial(ctx) {
    const maximum = maxImpostors(ctx.players.length)
    const setting = Number(ctx.settings.impostors ?? 1)
    const count = Number.isFinite(setting) ? Math.max(1, Math.min(maximum, Math.trunc(setting))) : 1
    const starter = ctx.settings.debateStarter
    const debateStarter = typeof starter === 'number' && Number.isInteger(starter) && starter >= 0 && starter < ctx.players.length
      ? starter : undefined
    return startRound({
      phase: 'reveal',
      round: 1,
      players: ctx.players,
      scores: createScores(ctx.players),
      complete: false,
      totalRounds: Math.max(1, Math.trunc(ctx.rounds)),
      seconds: ctx.seconds,
      seed: ctx.seed,
      count,
      debateStarter,
      words: shuffle(wordsIn(ctx.category), ctx.seed),
      word: '',
      impostors: [],
      seen: [],
      ballots: {},
      accused: [],
      guesses: {},
      votes: {},
      tied: false,
      impostorsWon: false,
      roundPoints: {},
    })
  },
  view: gameView,
  act(state, { id, playerId, value }) {
    if (state.complete || !state.players.some(player => player.id === playerId)) return state

    if (state.phase === 'reveal' || state.phase === 'clues') {
      if (id === 'timeout' && state.phase === 'clues') return { ...state, phase: 'discussion' }
      const previous = state.seen ?? Object.keys(state.clues ?? {})
      if (id !== 'seen' || previous.includes(playerId)) return state
      const seen = [...previous, playerId]
      return { ...state, seen, clues: undefined, phase: seen.length === state.players.length ? 'discussion' : 'reveal' }
    }

    if (state.phase === 'discussion') return id === 'begin-vote' || id === 'timeout' ? { ...state, phase: 'vote' } : state

    if (state.phase === 'vote') {
      if (id === 'timeout') return finishVote(state)
      const previous = state.ballots[playerId] ?? []
      if (id !== 'vote' || typeof value !== 'string' || playerId === value ||
        previous.length >= state.count || previous.includes(value) || !state.players.some(player => player.id === value)) return state
      const ballots = { ...state.ballots, [playerId]: [...previous, value] }
      const voted = { ...state, ballots }
      return state.players.every(player => ballots[player.id]?.length === state.count) ? finishVote(voted) : voted
    }

    if (state.phase === 'guess') {
      if (id === 'timeout') return resolveRound(state)
      const eligible = state.impostors.filter(impostor => state.accused.includes(impostor))
      if (id !== 'guess' || !eligible.includes(playerId) || state.guesses[playerId] !== undefined || typeof value !== 'string') return state
      const guess = value.trim()
      if (!normalize(guess) || guess.length > 60) return state
      const guesses = { ...state.guesses, [playerId]: guess }
      const guessed = { ...state, guesses }
      return eligible.every(impostor => guesses[impostor] !== undefined) ? resolveRound(guessed) : guessed
    }

    return id === 'next' ? startRound({ ...state, round: state.round + 1 }) : state
  },
}

export default game
