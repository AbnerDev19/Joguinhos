import {
  createScores,
  normalize,
  shuffle,
  type GameAction,
  type GameModule,
  type GameState,
  type GameView,
} from '../core'
import { questionCategories, questionsIn } from './questions'

interface MostLikelyState extends GameState {
  phase: 'vote' | 'result'
  totalRounds: number
  questions: string[]
  ballots: Record<string, string>
  seconds: number
}

const customCategory = 'Personalizadas'

function questionView(state: MostLikelyState, playerId: string): GameView {
  const question = state.questions[(state.round - 1) % state.questions.length]
  const currentPlayer = state.players.find(player => player.id === playerId)

  if (state.phase === 'vote') {
    const submitted = state.ballots[playerId] !== undefined
    return {
      title: question,
      description: submitted ? 'Voto registrado. O grupo verá a distribuição ao mesmo tempo.' : 'Escolha outra pessoa do grupo. Seu voto é anônimo.',
      notes: [`${Object.keys(state.ballots).length} de ${state.players.length} votos recebidos`],
      timeLimit: state.seconds,
      actions: submitted || !currentPlayer ? [] : [{
        id: 'vote',
        label: 'Registrar voto',
        kind: 'choice',
        options: state.players.filter(player => player.id !== playerId).map(player => ({ label: player.name, value: player.id })),
      }],
    }
  }

  const ballots = Object.values(state.ballots)
  const distribution = state.players.map(player => ({ player, votes: ballots.filter(vote => vote === player.id).length }))
    .sort((left, right) => right.votes - left.votes)
  const leaders = distribution.filter(row => row.votes === distribution[0]?.votes && row.votes > 0)
  let description = 'O tempo acabou sem votos nesta rodada.'
  if (leaders.length === 1) description = `${leaders[0].player.name} recebeu mais votos.`
  if (leaders.length > 1) description = `Empate entre ${leaders.map(({ player }) => player.name).join(', ')}.`

  return {
    title: question,
    description,
    entries: distribution.map(({ player, votes }) => ({
      label: player.name,
      playerId: player.id,
      value: `${votes} ${votes === 1 ? 'voto' : 'votos'} · ${ballots.length ? Math.round(votes / ballots.length * 100) : 0}%`,
    })),
    result: true,
    actions: state.complete || !currentPlayer ? [] : [{ id: 'next', label: 'Próxima pergunta', kind: 'button' }],
  }
}

export const game: GameModule<MostLikelyState> = {
  id: 'most-likely',
  title: 'Quem é mais provável?',
  description: 'Vote em segredo e descubra quem combina mais com cada situação.',
  category: 'Social',
  duration: '5–10 min',
  color: '#FFD16B',
  minPlayers: 3,
  categories: [...questionCategories, customCategory],
  cooperative: true,
  rules: [
    'Leia a situação apresentada na rodada.',
    'Vote anonimamente em outra pessoa do grupo.',
    'A distribuição dos votos aparece quando todos votam ou quando o tempo termina.',
    'O jogo termina depois da última pergunta, sem placar competitivo.',
  ],
  initial(ctx) {
    const seen = new Set<string>()
    const customQuestions = ctx.customContent.map(question => question.trim()).filter(question => {
      const key = normalize(question)
      if (!key || seen.has(key) || question.length > 180) return false
      seen.add(key)
      return true
    })
    const defaults = questionsIn(ctx.category)
    const pool = ctx.category === customCategory && customQuestions.length ? customQuestions : shuffle(defaults, ctx.seed)
    const questions = ctx.category === customCategory ? pool : [...customQuestions, ...pool]

    return {
      phase: 'vote',
      players: ctx.players,
      scores: createScores(ctx.players),
      round: 1,
      complete: false,
      totalRounds: Math.max(1, Math.trunc(ctx.rounds)),
      seconds: ctx.seconds,
      ballots: {},
      questions,
    }
  },
  view: questionView,
  act(state, action: GameAction) {
    if (state.complete || !state.players.some(player => player.id === action.playerId)) return state

    if (state.phase === 'result') {
      return action.id === 'next' ? { ...state, phase: 'vote', round: state.round + 1, ballots: {} } : state
    }

    if (action.id === 'timeout') return { ...state, phase: 'result', complete: state.round >= state.totalRounds }
    if (action.id !== 'vote' || state.ballots[action.playerId] !== undefined ||
      typeof action.value !== 'string' || action.value === action.playerId ||
      !state.players.some(player => player.id === action.value)) return state

    const ballots = { ...state.ballots, [action.playerId]: action.value }
    return Object.keys(ballots).length === state.players.length
      ? { ...state, ballots, phase: 'result', complete: state.round >= state.totalRounds }
      : { ...state, ballots }
  },
}

export default game
