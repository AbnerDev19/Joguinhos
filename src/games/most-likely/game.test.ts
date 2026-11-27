import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize, type GameContext } from '../core'
import { game } from './index'
import { questionsIn } from './questions'

const context: GameContext = {
  players: Array.from({ length: 3 }, (_, index) => ({ id: `p${index}`, name: `Jogador ${index + 1}`, avatar: index })),
  seconds: 40, seed: 17, rounds: 2, category: 'Personalizadas', settings: {},
  customContent: ['Quem criou a playlist?', 'Quem encontrou o café?', '  quem encontrou o cafe?  '],
}

test('200 perguntas distintas estão separadas por categoria', () => {
  const questions = questionsIn('').map(normalize)
  assert.equal(questions.length, 200)
  assert.equal(new Set(questions).size, 200)
  assert.equal(questionsIn('Viagens').length, 20)
})

test('perguntas personalizadas, votação anônima e encerramento sem pontuação', () => {
  let state = game.initial(context)
  assert.deepEqual(state.questions, ['Quem criou a playlist?', 'Quem encontrou o café?'])
  assert.equal(game.view(state, 'p0').title, context.customContent[0])
  assert.equal(game.act(state, { playerId: 'p0', id: 'vote', value: 'p0', now: 0 }), state)
  state = game.act(state, { playerId: 'p0', id: 'vote', value: 'p1', now: 1 })
  assert.equal(game.view(state, 'p2').entries, undefined)
  assert.equal(game.act(state, { playerId: 'p0', id: 'vote', value: 'p2', now: 2 }), state)
  state = game.act(state, { playerId: 'p1', id: 'vote', value: 'p2', now: 3 })
  state = game.act(state, { playerId: 'p2', id: 'vote', value: 'p0', now: 4 })
  const result = game.view(state, 'p2')
  assert.match(result.description ?? '', /^Empate/)
  assert.ok(result.entries?.every(entry => entry.value === '1 voto · 33%'))
  assert.deepEqual(Object.values(state.scores), [0, 0, 0])
  state = game.act(state, { playerId: 'p0', id: 'next', now: 5 })
  assert.equal(game.view(state, 'p0').title, context.customContent[1])
  state = game.act(state, { playerId: 'p0', id: 'timeout', now: 6 })
  assert.equal(state.complete, true)
  assert.equal(game.view(state, 'p1').actions?.length, 0)
})
