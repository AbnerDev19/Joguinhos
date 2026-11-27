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
  phase: 'clues' | 'discussion' | 'vote' | 'guess' | 'result'
  totalRounds: number
  seconds: number
  seed: number
  count: number
  words: string[]
  word: string
  impostors: string[]
  clues: Record<string, string>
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
    phase: 'clues',
    word: state.words[(state.round - 1) % state.words.length],
    impostors: participants.slice(0, state.count).map(player => player.id),
    clues: {},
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
  const privateRole = state.impostors.includes(playerId) ? 'Você é impostor. Tente descobrir a palavra.' : `Palavra secreta: ${state.word}`
  const secret = knownPlayer ? privateRole : undefined
  const clueEntries = state.players.filter(player => state.clues[player.id]).map(player => ({
    label: player.name,
    playerId: player.id,
    value: state.clues[player.id],
  }))

  switch (state.phase) {
    case 'clues':
      return {
        title: 'Uma dica por pessoa',
        description: state.clues[playerId] ? 'Sua dica foi registrada.' : 'Escreva uma pista curta sem revelar a palavra.',
        secret,
        notes: [`${Object.keys(state.clues).length} de ${state.players.length} dicas enviadas`],
        timeLimit: state.seconds,
        actions: !knownPlayer || state.clues[playerId] ? [] : [{ id: 'clue', kind: 'text', label: 'Enviar dica', placeholder: 'Sua dica' }],
      }
    case 'discussion':
      return {
        title: 'Hora de discutir',
        description: 'Conversem sobre as dicas antes de votar.',
        secret,
        entries: clueEntries,
        timeLimit: state.seconds,
        actions: knownPlayer ? [{ id: 'begin-vote', kind: 'button', label: 'Abrir votação' }] : [],
      }
    case 'vote': {
      const votedFor = state.ballots[playerId] ?? []
      const submitted = votedFor.length >= state.count
      return {
        title: 'Quem é impostor?',
        description: submitted ? 'Seu voto foi registrado.' : `Vote em ${state.count === 1 ? 'uma pessoa' : `${state.count} pessoas diferentes`}.`,
        secret,
        notes: [`${votedFor.length} de ${state.count} dos seus votos registrados`],
        entries: clueEntries,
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

export const game: GameModule<ImpostorState> = {
  id: 'impostor',
  title: 'O Impostor',
  description: 'Dê uma pista sem entregar a palavra. Depois, descubra quem está improvisando.',
  category: 'Dedução',
  duration: '8–15 min',
  color: '#5CE6BA',
  minPlayers: 3,
  categories: impostorCategories,
  settings: [{ id: 'impostors', label: 'Quantidade de impostores', type: 'number', min: 1, max: 4, defaultValue: 1 }],
  rules: [
    'Os investigadores recebem uma palavra secreta. Os impostores precisam descobrir qual é.',
    'Cada pessoa escreve uma pista curta. O grupo discute e cada jogador vota em tantos suspeitos quanto o número de impostores.',
    'As pessoas com mais votos são acusadas. Empates que passam do limite de suspeitos deixam as pessoas empatadas de fora.',
    'Um impostor acusado pode tentar adivinhar a palavra. Basta que um sobreviva à votação ou acerte a palavra para a equipe vencer.',
    'Cada integrante da equipe vencedora ganha 100 pontos.',
  ],
  initial(ctx) {
    const maximum = Math.max(1, Math.min(4, Math.floor((ctx.players.length - 1) / 2)))
    const setting = Number(ctx.settings.impostors ?? 1)
    const count = Number.isFinite(setting) ? Math.max(1, Math.min(maximum, Math.trunc(setting))) : 1
    return startRound({
      phase: 'clues',
      round: 1,
      players: ctx.players,
      scores: createScores(ctx.players),
      complete: false,
      totalRounds: Math.max(1, Math.trunc(ctx.rounds)),
      seconds: ctx.seconds,
      seed: ctx.seed,
      count,
      words: shuffle(wordsIn(ctx.category), ctx.seed),
      word: '',
      impostors: [],
      clues: {},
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

    if (state.phase === 'clues') {
      if (id === 'timeout') return { ...state, phase: 'discussion' }
      if (id !== 'clue' || state.clues[playerId] || typeof value !== 'string') return state
      const clue = value.trim()
      const normalizedClue = normalize(clue).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      const normalizedWord = normalize(state.word).replace(/[^\p{L}\p{N}]+/gu, ' ')
      if (!normalizedClue || clue.length > 60 || ` ${normalizedClue} `.includes(` ${normalizedWord} `)) return state
      const clues = { ...state.clues, [playerId]: clue }
      return { ...state, clues, phase: Object.keys(clues).length === state.players.length ? 'discussion' : 'clues' }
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
