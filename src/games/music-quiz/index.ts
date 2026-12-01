import {
  addScores,
  createScores,
  shuffle,
  type GameAction,
  type GameContext,
  type GameModule,
  type GameState,
  type GameView,
} from '../core'
import { localMusicProvider, musicGenres, type MusicChallenge, type MusicGenre } from './content'

export type { MusicChallenge, MusicGenre, MusicProvider } from './content'
export { localMusicProvider } from './content'

interface Guess {
  challengeId: string
  correct: boolean
  points: number
  place: number
}

export interface MusicState extends GameState {
  phase: 'listen' | 'reveal'
  seconds: number
  sequence: string[]
  choices: string[]
  allowHints: boolean
  hints: Record<string, boolean>
  guesses: Record<string, Guess>
  correctCount: number
}

const tracks = localMusicProvider.challenges()
const challenges = new Map(tracks.map((track) => [track.id, track]))
const genreBundles = musicGenres.map((genre) => localMusicProvider.challenges(genre))

function getTrack(id: string): MusicChallenge {
  const track = challenges.get(id)
  if (!track) throw new Error('Desafio musical indisponível.')
  return track
}

function createSequence(ctx: GameContext): string[] {
  const genre = musicGenres.find((item) => item === ctx.category)
  const difficulty = ctx.settings.difficulty
  const matchesDifficulty = (challenge: MusicChallenge) => (difficulty !== 'Fácil' && difficulty !== 'Médio') || challenge.level === difficulty
  const byGenre = shuffle(genreBundles, ctx.seed)
    .filter((bundle) => !genre || bundle[0]?.genre === genre)
    .map((bundle, index) => shuffle(bundle.filter(matchesDifficulty), ctx.seed + (index + 1) * 11))
  const queue: string[] = []
  const longest = Math.max(...byGenre.map((bundle) => bundle.length))
  for (let index = 0; index < longest; index++) {
    byGenre.forEach((bundle) => {
      const track = bundle[index]
      if (track) queue.push(track.id)
    })
  }
  const rounds = Math.max(1, ctx.rounds)
  return Array.from({ length: rounds }, (_, index) => queue[index % queue.length])
}

function buildChoices(challenge: MusicChallenge, seed: number): string[] {
  const otherTracks = localMusicProvider.challenges(challenge.genre).filter((item) => item.id !== challenge.id)
  const distractors = shuffle(otherTracks, seed).slice(0, 3)
  return shuffle([challenge, ...distractors], seed + 59).map((item) => item.id)
}

function reveal(state: MusicState): MusicState {
  const points = Object.fromEntries(Object.entries(state.guesses).map(([playerId, guess]) => [playerId, guess.points]))
  return { ...state, phase: 'reveal', scores: addScores(state.scores, points), complete: state.round >= state.sequence.length }
}

function initial(ctx: GameContext): MusicState {
  const sequence = createSequence(ctx)
  return {
    phase: 'listen',
    round: 1,
    players: ctx.players,
    scores: createScores(ctx.players),
    complete: false,
    seconds: ctx.seconds || 40,
    sequence,
    choices: buildChoices(getTrack(sequence[0]), ctx.seed),
    allowHints: ctx.settings.hints !== false,
    hints: {},
    guesses: {},
    correctCount: 0,
  }
}

function view(state: MusicState, playerId: string): GameView {
  const challenge = getTrack(state.sequence[state.round - 1])
  const guess = state.guesses[playerId]
  if (state.phase === 'reveal') {
    return {
      title: challenge.title,
      description: challenge.artist + ' · ' + challenge.genre,
      result: true,
      audioKey: challenge.audioKey,
      notes: challenge.originalLine ? [challenge.originalLine] : undefined,
      entries: state.players.map((player) => {
        const answer = state.guesses[player.id]
        const result = answer
          ? answer.correct ? '+' + answer.points + ' pontos · ' + answer.place + 'º acerto' : getTrack(answer.challengeId).title
          : 'Sem resposta'
        return { label: player.name, value: result, playerId: player.id }
      }),
      actions: state.complete ? [] : [{ id: 'continue', kind: 'button', label: 'Próxima música' }],
    }
  }

  const notes = [challenge.genre + ' · ' + challenge.level]
  if (state.hints[playerId]) {
    notes.push(challenge.hint)
    if (challenge.originalLine) notes.push(challenge.originalLine)
  }
  if (guess) {
    return {
      title: 'Resposta registrada',
      description: 'Você escolheu ' + getTrack(guess.challengeId).title + '. O gabarito aparece quando a rodada acabar.',
      notes,
      timeLimit: state.seconds,
      audioKey: challenge.audioKey,
    }
  }

  return {
    title: 'Qual é a música?',
    description: challenge.clue,
    notes,
    audioKey: challenge.audioKey,
    timeLimit: state.seconds,
    actions: [
      {
        id: 'guess',
        kind: 'choice',
        label: 'Identifique a faixa',
        options: state.choices.map((id) => ({ label: getTrack(id).title, value: id })),
      },
      ...(state.allowHints && !state.hints[playerId]
        ? [{ id: 'hint', kind: 'button' as const, label: 'Pedir dica (−25 pontos)' }]
        : []),
    ],
  }
}

function act(state: MusicState, action: GameAction): MusicState {
  const playerId = action.playerId
  if (state.complete || !state.players.some((player) => player.id === playerId)) return state
  if (state.phase === 'reveal') {
    if (action.id !== 'continue') return state
    const round = state.round + 1
    const next = getTrack(state.sequence[round - 1])
    return { ...state, phase: 'listen', round, choices: buildChoices(next, round + state.sequence.length * 53), guesses: {}, hints: {}, correctCount: 0 }
  }
  if (action.id === 'timeout') return playerId === state.players[0]?.id ? reveal(state) : state
  if (state.guesses[playerId]) return state
  if (action.id === 'hint' && state.allowHints && !state.hints[playerId]) {
    return { ...state, hints: { ...state.hints, [playerId]: true } }
  }
  if (action.id !== 'guess' || typeof action.value !== 'string' || !state.choices.includes(action.value)) return state

  const correct = action.value === state.sequence[state.round - 1]
  const place = correct ? state.correctCount + 1 : 0
  const points = correct ? Math.max(10, 120 - (place - 1) * 10 - (state.hints[playerId] ? 25 : 0)) : 0
  const guesses = { ...state.guesses, [playerId]: { challengeId: action.value, correct, place, points } }
  const next = { ...state, guesses, correctCount: state.correctCount + Number(correct) }
  return Object.keys(guesses).length === state.players.length ? reveal(next) : next
}

export const game: GameModule<MusicState> = {
  id: 'music-quiz',
  title: 'Qual é a música?',
  description: 'Identifique a faixa com pistas, trechos autorais e uma boa memória musical.',
  minPlayers: 2,
  category: 'Música',
  duration: '5–10 min',
  color: '#FF8464',
  categories: [...musicGenres],
  settings: [
    { id: 'hints', label: 'Permitir dicas', type: 'toggle', defaultValue: true },
    {
      id: 'difficulty', label: 'Dificuldade', type: 'choice', defaultValue: 'Mista',
      options: ['Mista', 'Fácil', 'Médio'].map((label) => ({ label, value: label })),
    },
  ],
  rules: [
    'Leia a pista. Faixas autorais incluem um trecho gravado para o jogo.',
    'Cada pessoa escolhe um título em segredo. Você tem uma tentativa por rodada.',
    'Os primeiros acertos valem mais pontos. Usar uma dica reduz o prêmio em 25.',
    'O gabarito aparece quando todas as pessoas respondem ou o tempo acaba.',
  ],
  initial,
  view,
  act,
}

export default game
