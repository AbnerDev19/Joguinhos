import assert from 'node:assert/strict'
import test from 'node:test'
import type { GameContext } from '../core'
import { game } from './index'

function context(playerCount: number): GameContext {
  return {
    players: Array.from({ length: playerCount }, (_, index) => ({ id: `p${index}`, name: `Jogador ${index + 1}`, avatar: index })),
    seconds: 40, seed: 17, rounds: 1, category: '', settings: {}, customContent: [],
  }
}

test('a cidade protege o alvo, investiga em segredo e vence ao expulsar o assassino', () => {
  let state = game.initial(context(5))
  const [killer, doctor, detective, civilian] = ['killer', 'doctor', 'detective', 'citizen'].map(role => {
    return Object.entries(state.roles).find(([, value]) => value === role)![0]
  })
  assert.equal(game.act(state, { playerId: civilian, id: 'night-action', value: killer, now: 0 }), state)
  state = game.act(state, { playerId: killer, id: 'night-action', value: civilian, now: 1 })
  state = game.act(state, { playerId: doctor, id: 'night-action', value: civilian, now: 2 })
  state = game.act(state, { playerId: detective, id: 'night-action', value: killer, now: 3 })
  assert.equal(state.phase, 'day')
  assert.equal(state.alive.length, 5)
  assert.match(game.view(state, detective).secret ?? '', /Investigações: .*: assassino\./u)
  assert.doesNotMatch(game.view(state, civilian).secret ?? '', /Investigações/u)
  state = game.act(state, { playerId: civilian, id: 'begin-vote', now: 4 })
  for (const { id } of state.players) {
    state = game.act(state, { playerId: id, id: 'vote', value: id === killer ? civilian : killer, now: 5 })
  }
  assert.equal(state.complete, true)
  assert.equal(state.winner, 'city')
  assert.equal(state.scores[killer], 0)
  assert.equal(state.scores[civilian], 100)
})

test('dez pessoas recebem dois assassinos e empate no dia preserva os participantes', () => {
  let state = game.initial(context(10))
  const killers = Object.keys(state.roles).filter(id => state.roles[id] === 'killer')
  const citizens = Object.keys(state.roles).filter(id => state.roles[id] === 'citizen')
  const host = state.players[0].id
  assert.equal(killers.length, 2)
  assert.match(game.view(state, killers[0]).secret ?? '', /Sua equipe/u)
  state = game.act(state, { playerId: killers[0], id: 'night-action', value: citizens[0], now: 0 })
  state = game.act(state, { playerId: killers[1], id: 'night-action', value: citizens[1], now: 1 })
  state = game.act(state, { playerId: host, id: 'timeout', now: 2 })
  assert.equal(state.alive.length, 10)
  state = game.act(state, { playerId: host, id: 'timeout', now: 3 })
  state = game.act(state, { playerId: killers[0], id: 'vote', value: citizens[0], now: 4 })
  state = game.act(state, { playerId: killers[1], id: 'vote', value: citizens[1], now: 5 })
  state = game.act(state, { playerId: host, id: 'timeout', now: 6 })
  assert.equal(state.day, 2)
  assert.equal(state.alive.length, 10)
  assert.match(state.news, /empatou/u)
})

test('eliminados viram espectadores e assassinos vencem por paridade', () => {
  let state = game.initial(context(5))
  const killer = Object.keys(state.roles).find(id => state.roles[id] === 'killer')!
  const victims = state.alive.filter(id => id !== killer)
  for (const [index, victim] of victims.slice(0, 3).entries()) {
    state = game.act(state, { playerId: killer, id: 'night-action', value: victim, now: index * 10 })
    state = game.act(state, { playerId: killer, id: 'timeout', now: index * 10 + 1 })
    assert.ok(!state.alive.includes(victim))
    if (!state.complete) {
      assert.match(game.view(state, victim).secret ?? '', /espectador/u)
      assert.equal(game.act(state, { playerId: victim, id: 'begin-vote', now: 12 }), state)
      state = game.act(state, { playerId: killer, id: 'timeout', now: index * 10 + 2 })
      assert.equal(game.act(state, { playerId: victim, id: 'vote', value: killer, now: 13 }), state)
      state = game.act(state, { playerId: killer, id: 'timeout', now: index * 10 + 3 })
    }
  }
  assert.equal(state.complete, true)
  assert.equal(state.winner, 'killers')
  assert.equal(state.scores[killer], 100)
})

test('rodada sem eliminações encerra no limite de dias e inicia o próximo ciclo', () => {
  let state = game.initial({ ...context(5), rounds: 2 })
  const playerId = state.players[0].id
  assert.equal(game.view(state, 'constructor').secret, undefined)
  assert.equal(game.act(state, { playerId: 'constructor', id: 'timeout', now: 0 }), state)
  for (let i = 0; i < 30; i += 1) state = game.act(state, { playerId, id: 'timeout', now: i })
  assert.equal(state.winner, 'draw')
  assert.equal(state.phase, 'result')
  assert.equal(state.complete, false)
  assert.equal(state.day, 10)
  assert.deepEqual(Object.values(state.scores), [0, 0, 0, 0, 0])
  state = game.act(state, { playerId, id: 'next', now: 31 })
  assert.equal(state.round, 2)
  assert.equal(state.day, 1)
  assert.equal(state.phase, 'night')
})
