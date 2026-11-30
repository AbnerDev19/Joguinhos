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

test('a palavra e as dicas ficam privadas na fase de envio', () => {
  let state = game.initial(context())
  const impostor = state.impostors[0]
  const investigator = state.players.find(player => player.id !== impostor)!.id
  assert.match(game.view(state, investigator).secret ?? '', new RegExp(state.word, 'u'))
  assert.ok(!game.view(state, impostor).secret?.includes(state.word))
  assert.equal(game.view(state, 'estranho').secret, undefined)
  assert.equal(game.act(state, { playerId: investigator, id: 'clue', value: `Pode ser ${state.word}!`, now: 0 }), state)
  state = game.act(state, { playerId: investigator, id: 'clue', value: 'Minha pista privada', now: 1 })
  assert.equal(game.view(state, impostor).entries, undefined)
  state = game.act(state, { playerId: impostor, id: 'timeout', now: 2 })
  assert.equal(state.phase, 'discussion')
  assert.equal(game.view(state, impostor).entries?.[0]?.value, 'Minha pista privada')
})

test('o impostor descoberto pode virar a rodada e os pontos persistem na próxima', () => {
  let state = game.initial(context(5, 2))
  const impostor = state.impostors[0]
  const investigator = state.players.find(player => player.id !== impostor)!.id
  for (const player of state.players) state = game.act(state, { playerId: player.id, id: 'clue', value: 'Difícil de lembrar', now: 0 })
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
  assert.equal(state.phase, 'clues')
})

test('empate deixa todos os empatados fora da acusação', () => {
  let state = game.initial(context())
  const { players } = state
  state = game.act(state, { playerId: players[0].id, id: 'timeout', now: 0 })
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
  state = game.act(state, { playerId, id: 'timeout', now: 0 })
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
