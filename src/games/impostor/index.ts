import { createScores, shuffle, type GameModule, type GameState, type GameView } from '../core'
import { answerFormat, impostorCategories, wordsIn } from './words'

export interface ImpostorState extends GameState {
  phase: 'reveal' | 'clues' | 'discussion' | 'vote' | 'guess' | 'result'
  totalRounds: number
  seed: number
  count: number
  debateStarter?: number
  theme?: string
  playedCards?: string[]
  word: string
  impostors: string[]
  seen?: string[]
  clues?: Record<string, string>
}

export function seenImpostorPlayers(state: ImpostorState): readonly string[] {
  return state.seen ?? Object.keys(state.clues ?? {})
}

export function isImpostorHandoff(state: ImpostorState): boolean {
  return state.phase === 'reveal' || state.phase === 'clues'
}

export function impostorPrivateCard(state: ImpostorState, playerId: string): string | undefined {
  if (state.phase === 'result' || !state.players.some(player => player.id === playerId)) return undefined
  if (state.impostors.includes(playerId)) return 'Impostor'
  return answerFormat(state.word) ? state.word : `Palavra secreta: ${state.word}`
}

function startRound(state: ImpostorState): ImpostorState {
  const participants = shuffle(state.players, state.seed + state.round * 104729)
  const pool = shuffle(wordsIn(state.theme ?? ''), state.seed ^ (state.round * 1664525))
  const playedCards = state.playedCards ?? [state.word]
  const word = pool.find(card => !playedCards.includes(card)) ?? pool.find(card => card !== state.word) ?? pool[0]
  return {
    ...state,
    phase: 'reveal',
    word,
    playedCards: [...playedCards, word],
    impostors: participants.slice(0, state.count).map(player => player.id),
    seen: [],
    clues: undefined,
  }
}

function gameView(state: ImpostorState, playerId: string): GameView {
  const knownPlayer = state.players.some(player => player.id === playerId)
  if (isImpostorHandoff(state)) {
    const seen = seenImpostorPlayers(state)
    const alreadySeen = seen.includes(playerId)
    return {
      title: 'Veja sua palavra',
      secret: !alreadySeen ? impostorPrivateCard(state, playerId) : undefined,
      notes: [`${seen.length} de ${state.players.length} jogadores já viram`],
      actions: knownPlayer && !alreadySeen ? [{ id: 'seen', kind: 'button', label: 'Já vi' }] : [],
    }
  }
  const host = playerId === state.players[0].id
  if (state.phase === 'result') {
    return {
      title: 'Papéis revelados',
      description: answerFormat(state.word) ? 'Pergunta da rodada\n' + state.word : `A palavra secreta era ${state.word}.`,
      entries: state.players.map(player => ({
        label: player.name,
        playerId: player.id,
        value: state.impostors.includes(player.id) ? 'Impostor' : 'Investigador',
      })),
      result: true,
      actions: state.complete || !host ? [] : [{ id: 'next', kind: 'button', label: 'Próxima rodada' }],
    }
  }
  const drawn = shuffle(state.players, state.seed ^ (state.round * 2654435761))[0]
  const starter = state.debateStarter ?? state.players.findIndex(player => player.id === drawn?.id)
  const order = [...state.players.slice(starter), ...state.players.slice(0, starter)]
  return {
    title: 'Hora de discutir',
    description: `${order[0].name} começa. Depois do debate, façam a votação em voz alta.`,
    entries: order.map((player, index) => ({ label: `${index + 1}º a falar`, value: player.name, playerId: player.id })),
    actions: [
      ...(knownPlayer && !seenImpostorPlayers(state).includes(playerId)
        ? [{ id: 'seen', kind: 'button' as const, label: 'Já vi' }] : []),
      ...(host ? [{ id: 'reveal-roles', kind: 'button' as const, label: 'Revelar papéis' }] : []),
    ],
  }
}

export function maxImpostors(playerCount: number): number {
  return Math.max(1, Math.min(4, Math.floor((playerCount - 1) / 2)))
}

export const game: GameModule<ImpostorState> = {
  id: 'impostor',
  title: 'O Impostor',
  description: 'Veja o cartão secreto e descubra quem está improvisando.',
  category: 'Dedução',
  duration: '8–15 min',
  color: '#5CE6BA',
  minPlayers: 3,
  cooperative: true,
  categories: impostorCategories,
  settings: [{ id: 'impostors', label: 'Quantidade de impostores', type: 'number', min: 1, max: 4, defaultValue: 1 }],
  rules: [
    'Cada jogador toca no próprio nome, vê o cartão em segredo e confirma com Já vi.',
    'Sigam a ordem de fala e votem pessoalmente. É possível consultar o cartão secreto durante o debate.',
    'Em rodadas de perguntas, respondam usando o formato indicado, sem ler a pergunta em voz alta.',
    'Após a votação, devolvam o celular ao dono para revelar o cartão e os papéis. O grupo pode trocar o tema para a próxima rodada.',
  ],
  initial(ctx) {
    const setting = Number(ctx.settings.impostors ?? 1)
    const count = Number.isFinite(setting) ? Math.max(1, Math.min(maxImpostors(ctx.players.length), Math.trunc(setting))) : 1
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
      seed: ctx.seed,
      count,
      debateStarter,
      theme: impostorCategories.includes(ctx.category) ? ctx.category : '',
      playedCards: typeof ctx.settings.previousCard === 'string' ? [ctx.settings.previousCard] : [],
      word: '',
      impostors: [],
    })
  },
  view: gameView,
  act(state, { id, playerId, value }) {
    if (state.complete || !state.players.some(player => player.id === playerId)) return state
    const handingOff = isImpostorHandoff(state)
    if (id === 'seen' && state.phase !== 'result') {
      const previous = seenImpostorPlayers(state)
      if (previous.includes(playerId)) return state
      const seen = [...previous, playerId]
      const phase = handingOff ? (seen.length === state.players.length ? 'discussion' : 'reveal') : state.phase
      return { ...state, seen, clues: undefined, phase }
    }
    if (handingOff) return state
    if (playerId !== state.players[0].id) return state
    if (state.phase === 'result') {
      if (id !== 'next') return state
      const theme = typeof value === 'string' ? value : state.theme ?? ''
      if (theme !== '' && !impostorCategories.includes(theme)) return state
      return startRound({ ...state, theme, round: state.round + 1 })
    }
    if (id !== 'reveal-roles') return state
    return { ...state, phase: 'result', complete: state.round >= state.totalRounds }
  },
}

export default game
