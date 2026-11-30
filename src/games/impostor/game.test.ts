import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize, type GameContext } from '../core'
import { game } from './index'
import { wordsIn } from './words'

function context(playerCount = 3, rounds = 1): GameContext {
  return {
    players: Array.from({ length: playerCount }, (_, index) => ({ id: `p${index}`, name: `Jogador ${index + 1}`, avatar: index })),
    seconds: 40, seed: 17, rounds, category: '', settings: {}, customContent: [],
  }
}

test('o catálogo tem 312 palavras distintas por categoria', () => {
  const words = wordsIn('').map(normalize)
  assert.equal(words.length, 312)
  assert.equal(new Set(words).size, 312)
  assert.ok(wordsIn('Animais').includes('Capivara'))
})

test('cada jogador vê só seu segredo e confirma sem digitar uma dica', () => {
  let state = game.initial(context())
  const impostor = state.impostors[0]
  const investigator = state.players.find(player => player.id !== impostor)!.id
  assert.match(game.view(state, investigator).secret ?? '', new RegExp(state.word, 'u'))
  assert.match(game.view(state, impostor).secret ?? '', /Você é impostor/)
  assert.ok(!game.view(state, impostor).secret?.includes(state.word))
  assert.equal(game.view(state, 'estranho').secret, undefined)
  assert.deepEqual(game.view(state, investigator).actions, [{ id: 'seen', kind: 'button', label: 'Já vi' }])
  assert.equal(game.act(state, { playerId: investigator, id: 'clue', value: 'Pista antiga', now: 0 }), state)
  const confirmed = { playerId: investigator, id: 'seen', now: 1 }
  state = game.act(state, confirmed)
  assert.equal(game.act(state, confirmed), state)
  assert.equal(game.view(state, investigator).secret, undefined)
  for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 2 })
  assert.equal(state.phase, 'discussion')
  assert.equal(game.view(state, investigator).secret, undefined)
  assert.equal(game.view(state, investigator).entries, undefined)
})

test('uma partida antiga pode continuar sem mostrar as dicas salvas', () => {
  const state = game.initial(context())
  const [first, second, third] = state.players
  const old = { ...state, phase: 'clues' as const, seen: undefined, clues: { [first.id]: 'Dica antiga' } }
  assert.deepEqual(game.view(old, first.id).actions, [])
  const updated = game.act(old, { playerId: second.id, id: 'seen', now: 1 })
  const finished = game.act(updated, { playerId: third.id, id: 'seen', now: 2 })
  assert.equal(finished.phase, 'discussion')
  assert.equal(typeof finished.clues, 'undefined')
})

test('o impostor descoberto pode virar a rodada e os pontos persistem na próxima', () => {
  let state = game.initial(context(5, 2))
  const impostor = state.impostors[0]
  const investigator = state.players.find(player => player.id !== impostor)!.id
  for (const player of state.players) state = game.act(state, { playerId: player.id, id: 'seen', now: 0 })
  state = game.act(state, { playerId: investigator, id: 'begin-vote', now: 1 })
  for (const player of state.players) {
    const target = player.id === impostor ? investigator : impostor
    state = game.act(state, { playerId: player.id, id: 'vote', value: target, now: 2 })
  }
  assert.equal(state.phase, 'guess')
  assert.equal(game.act(state, { playerId: investigator, id: 'guess', value: state.word, now: 3 }), state)
  state = game.act(state, { playerId: impostor, id: 'guess', value: normalize(state.word), now: 4 })
  assert.equal(state.phase, 'result')
  assert.deepEqual(Object.values(state.roundPoints).sort(), [0, 0, 0, 0, 100])
  assert.equal(state.scores[impostor], 100)
  state = game.act(state, { playerId: investigator, id: 'next', now: 5 })
  assert.equal(state.round, 2)
  assert.equal(state.scores[impostor], 100)
  assert.equal(state.phase, 'reveal')
})

test('empate deixa todos os empatados fora da acusação', () => {
  let state = game.initial(context())
  const { players } = state
  for (const { id } of players) state = game.act(state, { playerId: id, id: 'seen', now: 0 })
  state = game.act(state, { playerId: players[0].id, id: 'timeout', now: 1 })
  for (const [index, player] of players.entries()) {
    state = game.act(state, { playerId: player.id, id: 'vote', value: players[(index + 1) % players.length].id, now: 2 })
  }
  assert.deepEqual(state.accused, [])
  assert.equal(state.tied, true)
  assert.equal(state.impostorsWon, true)
  assert.equal(state.complete, true)
})

test('até quatro impostores jogam com dez pessoas e cada suspeito recebe só um voto por pessoa', () => {
  let state = game.initial({ ...context(10), settings: { impostors: 4 } })
  assert.equal(state.impostors.length, 4)
  const voters = state.players.filter(player => !state.impostors.includes(player.id))
  const playerId = voters[0].id
  for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 0 })
  state = game.act(state, { playerId, id: 'timeout', now: 1 })
  const action = { playerId, id: 'vote', value: state.impostors[0], now: 2 }
  state = game.act(state, action)
  assert.equal(game.act(state, action), state)
  for (const { id } of voters) {
    for (const value of state.impostors) state = game.act(state, { playerId: id, id: 'vote', value, now: 3 })
  }
  state = game.act(state, { playerId, id: 'timeout', now: 4 })
  assert.equal(state.phase, 'guess')
  state = game.act(state, { playerId, id: 'timeout', now: 5 })
  assert.equal(state.complete, true)
  assert.equal(state.impostorsWon, false)
  assert.ok(voters.every(voter => state.scores[voter.id] === 100))
})
