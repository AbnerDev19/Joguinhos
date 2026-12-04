import { shuffle, type GameModule, type GameView } from '../core'
import { game, initialImpostor, impostorPrivateCard, impostorPrivateClue, type ImpostorState } from './index'

export type OnlineImpostorState = Omit<ImpostorState, 'phase'> & {
  phase: 'reveal' | 'countdown' | 'answer' | 'discussion' | 'vote' | 'result'
  order: string[]
  turn: number
  responses: Record<string, string>
  votes: Record<string, string>
  messages?: NonNullable<GameView['messages']>
}

function turnView(state: OnlineImpostorState, playerId: string): GameView {
  const current = state.players.find(player => player.id === state.order[state.turn])!
  const active = current.id === playerId
  const countdown = state.phase === 'countdown'
  return {
    title: active ? 'Sua vez' : `Vez de ${current.name}`,
    description: countdown ? 'Prepare-se para responder.' : active ? 'Escreva uma palavra ou frase sem revelar o cartão.' : 'Aguardando a resposta.',
    secret: active ? impostorPrivateCard(state, playerId) : undefined,
    notes: active ? privateNotes(state, playerId) : [],
    timeLimit: countdown ? 3 : 45,
    entries: responses(state),
    actions: active && !countdown
      ? [{ id: 'answer', kind: 'text', label: 'Enviar resposta', placeholder: 'Palavra ou frase' }]
      : [],
  }
}

function privateNotes(state: OnlineImpostorState, playerId: string) {
  const clue = impostorPrivateClue(state, playerId)
  return clue ? [`Sua dica: ${clue}`] : []
}

function responses(state: OnlineImpostorState) {
  return state.order.slice(0, state.turn).map(id => ({
    playerId: id,
    label: state.players.find(player => player.id === id)!.name,
    value: state.responses[id] || 'Sem resposta',
  }))
}

const chatLimit = 240

export function initialSharedImpostor(ctx: Parameters<typeof initialImpostor>[0], previousImpostors?: readonly string[]) {
  return roundState(initialImpostor(ctx, previousImpostors))
}

function roundState(state: ImpostorState): OnlineImpostorState {
  return {
    ...state,
    phase: 'reveal',
    order: shuffle(state.players, state.seed ^ Math.imul(state.round, 0x9e3779b1)).map(player => player.id),
    turn: 0,
    responses: {},
    votes: {},
  }
}

function nextTurn(state: OnlineImpostorState, answer: string): OnlineImpostorState {
  const turn = state.turn + 1
  return {
    ...state, turn,
    responses: { ...state.responses, [state.order[state.turn]]: answer },
    phase: turn < state.order.length ? 'countdown' : 'discussion',
  }
}

function finish(state: OnlineImpostorState): OnlineImpostorState {
  return { ...state, phase: 'result', complete: state.round >= state.totalRounds }
}

export const onlineImpostor: GameModule<OnlineImpostorState> = {
  ...game,
  initial: initialSharedImpostor,
  view(state, playerId) {
    if (state.phase === 'reveal') {
      const card = game.view({ ...state, phase: state.phase }, playerId)
      return { ...card, notes: [...(card.notes ?? []), ...(card.secret ? privateNotes(state, playerId) : [])], timeLimit: 60 }
    }
    if (state.phase === 'result') {
      const result = game.view({ ...state, phase: state.phase }, playerId)
      const counts = state.players.map(player => Object.values(state.votes).filter(id => id === player.id).length)
      const highest = Math.max(...counts)
      const suspects = state.players.filter((_, index) => counts[index] === highest)
      const outcome = highest === 0 ? 'Ninguém votou.'
        : suspects.length > 1 ? 'A votação terminou empatada.'
          : state.impostors.includes(suspects[0].id) ? 'O grupo descobriu o impostor!' : 'O impostor enganou o grupo!'
      return { ...result, notes: [outcome], entries: result.entries?.map((entry, index) => ({
        ...entry, value: `${entry.value} · ${counts[index]} voto(s) · ${state.responses[entry.playerId!] || 'Sem resposta'}`,
      })) }
    }
    if (state.phase === 'discussion') {
      return {
        title: 'Discussão',
        description: 'Conversem sobre quem pode ser o impostor. A votação abre quando o tempo acabar.',
        entries: responses(state),
        messages: state.messages ?? [],
        timeLimit: 60,
        actions: [{ id: 'chat', kind: 'text', label: 'Enviar mensagem', placeholder: 'Escreva no chat', maxLength: chatLimit }],
      }
    }
    if (state.phase === 'vote') {
      const voted = Boolean(state.votes[playerId])
      return {
        title: 'Quem é o impostor?',
        description: voted ? 'Voto registrado. Aguardando o grupo.' : 'Confira as respostas e escolha um suspeito.',
        entries: responses(state),
        timeLimit: 45,
        actions: voted ? [] : [{
          id: 'vote', kind: 'choice', label: 'Vote em um suspeito',
          options: state.players.filter(player => player.id !== playerId).map(player => ({ value: player.id, label: player.name })),
        }],
      }
    }
    return turnView(state, playerId)
  },
  act(state, action) {
    const { id, playerId, value } = action
    if (state.complete || !state.players.some(player => player.id === playerId)) return state
    switch (state.phase) {
      case 'reveal': {
        if (id === 'timeout') return { ...state, phase: 'countdown' }
        const local = { ...state, phase: state.phase }
        const revealed = game.act(local, action)
        if (revealed === local) return state
        return { ...state, ...revealed, phase: revealed.phase === 'discussion' ? 'countdown' : 'reveal' }
      }
      case 'countdown':
        return id === 'timeout' ? { ...state, phase: 'answer' } : state
      case 'answer': {
        if (id === 'timeout') return nextTurn(state, '')
        if (id !== 'answer' || playerId !== state.order[state.turn] || typeof value !== 'string') return state
        const answer = value.trim()
        return answer && answer.length <= 80 ? nextTurn(state, answer) : state
      }
      case 'discussion': {
        if (id === 'timeout') return { ...state, phase: 'vote' }
        if (id !== 'chat' || typeof value !== 'string') return state
        const text = value.trim()
        if (!text || text.length > chatLimit) return state
        const messages = state.messages ?? []
        const name = state.players.find(player => player.id === playerId)!.name
        const message = { id: (messages[messages.length - 1]?.id ?? 0) + 1, name, text }
        return { ...state, messages: [...messages.slice(-79), message] }
      }
      case 'vote': {
        if (id === 'timeout') return finish(state)
        if (id !== 'vote' || typeof value !== 'string' || state.votes[playerId] || value === playerId || !state.players.some(player => player.id === value)) return state
        const voted = { ...state, votes: { ...state.votes, [playerId]: value } }
        return Object.keys(voted.votes).length === state.players.length ? finish(voted) : voted
      }
      case 'result': {
        const local = { ...state, phase: state.phase }
        const next = game.act(local, action)
        return next === local ? state : roundState(next)
      }
      default:
        return state
    }
  },
}
