import assert from 'node:assert/strict'
import test from 'node:test'
import type { GameContext } from '../core'
import { game, type IslandState } from './index'
import { islandEvents } from './content'

const context: GameContext = {
  players: Array.from({ length: 4 }, (_, avatar) => ({ id: 'p' + avatar, name: 'Jogador ' + avatar, avatar })),
  category: '',
  rounds: 3,
  seconds: 30,
  seed: 71,
  settings: {},
  customContent: [],
}

function action(state: IslandState, playerId: string, id: string, value?: string) {
  return game.act(state, { playerId, id, value, now: 1 })
}

function all(state: IslandState, id: string, value?: string) {
  return state.players.reduce((current, { id: playerId }) => action(current, playerId, id, value), state)
}

test('eventos, inventários e cartas de objetivo permanecem determinísticos e privados', () => {
  assert.equal(new Set(islandEvents.map((event) => event.id)).size, 100)
  const state = game.initial(context)
  assert.deepEqual(state, game.initial(context))
  assert.deepEqual(JSON.parse(JSON.stringify(state)), state)
  assert.notEqual(game.view(state, 'p0').secret, game.view(state, 'p1').secret)
  assert.ok(!JSON.stringify(game.view(state, 'p0').entries).includes('OBJETIVO'))
  assert.equal(action(state, 'p0', 'vote', 'inexistente'), state)
  assert.equal(action(state, 'p1', 'timeout'), state)
})

test('uma troca depende de confirmação e uma aliança protege contra escassez', () => {
  let state = { ...game.initial(context), eventOrder: [0] }
  state = all(state, 'vote', 'shelter')
  state = all(state, 'activity', 'rest')
  assert.equal(state.phase, 'market')
  state = action(state, 'p0', 'target', 'p1')
  state = action(state, 'p0', 'offer', 'food/water')
  assert.ok(game.view(state, 'p1').actions?.some((prompt) => prompt.id === 'trade-response'))
  assert.equal(action(state, 'p2', 'trade-response', 'accept/p0'), state)
  assert.deepEqual(state.people.p0.supplies, { food: 2, water: 3, wood: 1 })
  state = action(state, 'p1', 'trade-response', 'accept/p0')
  assert.deepEqual(state.people.p0.supplies, { food: 1, water: 4, wood: 1 })
  assert.equal(action(state, 'p0', 'target', 'p2'), state)
  assert.equal(action(state, 'p1', 'trade-response', 'accept/p0'), state)
  state = action(state, 'p1', 'ally', 'p0')
  state = action(state, 'p0', 'ally-response', 'accept/p1')
  assert.equal(state.people.p0.ally, 'p1')
  state = { ...state, people: { ...state.people, p0: { ...state.people.p0, supplies: { ...state.people.p0.supplies, food: 0 } } } }
  state = all(state, 'ready')
  assert.equal(state.phase, 'reveal')
  assert.equal(state.people.p0.health, 10)
  assert.ok(state.log.some((line) => line.includes('dividiu comida')))
})

test('dez jogadores podem abrir a rota de resgate e terminar duas noites', () => {
  let state = {
    ...game.initial({
      ...context,
      players: Array.from({ length: 10 }, (_, avatar) => ({ id: 'p' + avatar, name: 'Jogador ' + avatar, avatar })),
    }),
    eventOrder: [10],
  }
  state = all(state, 'vote', 'scout')
  state = all(state, 'activity', 'explore')
  assert.ok(state.progress >= state.rescueTarget)
  assert.ok(state.people.p0.inventory.length)
  state = all(state, 'ready')
  assert.equal(state.complete, false)
  state = action(state, 'p0', 'continue')
  state = action(state, 'p0', 'timeout')
  state = action(state, 'p0', 'timeout')
  state = action(state, 'p0', 'timeout')
  assert.equal(state.complete, true)
  assert.equal(state.rescued, true)
  assert.ok(Object.values(state.scores).every((points) => points >= 30))
  assert.equal(game.view(state, 'p0').title, 'Resgate à vista!')
})

test('falta de água ou comida pode eliminar jogadores e concluir a expedição', () => {
  let state = { ...game.initial(context), eventOrder: [0] }
  state = {
    ...state,
    people: Object.fromEntries(state.players.map(({ id }) => [id, {
      ...state.people[id], health: 2, supplies: { food: 0, water: 0, wood: 1 },
    }])),
  }
  state = action(state, 'p0', 'timeout')
  state = action(state, 'p0', 'timeout')
  state = action(state, 'p0', 'timeout')
  assert.equal(state.complete, true)
  assert.equal(state.rescued, false)
  assert.equal(game.view(state, 'p3').title, 'A ilha venceu')
  assert.ok(game.view(state, 'p3').entries?.every((entry) => entry.value === 'Observando'))
})
