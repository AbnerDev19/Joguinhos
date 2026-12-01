import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize, type GameContext } from '../core'
import { game, localMusicProvider } from './index'

const context: GameContext = {
  players: Array.from({ length: 3 }, (_, avatar) => ({ id: 'p' + avatar, name: 'Jogador ' + avatar, avatar })),
  category: 'Temas autorais',
  rounds: 2,
  seconds: 30,
  seed: 71,
  settings: {},
  customContent: [],
}

test('o acervo local tem pistas distintas e áudio exclusivo dos temas originais', () => {
  const challenges = localMusicProvider.challenges()
  assert.equal(challenges.length, 154)
  assert.equal(new Set(challenges.map((track) => track.id)).size, challenges.length)
  assert.equal(new Set(challenges.map((track) => normalize(track.title))).size, challenges.length)
  assert.equal(new Set(challenges.map((track) => track.clue)).size, challenges.length)
  const originals = localMusicProvider.challenges('Temas autorais')
  assert.equal(originals.length, 6)
  assert.ok(originals.every((track) => track.audioKey && track.originalLine))
  assert.ok(challenges.filter((track) => track.genre !== 'Temas autorais').every((track) => !track.audioKey))
})

test('cada gênero novo tem cinco rodadas médias sem repetir títulos', () => {
  for (const category of ['MPB', 'Samba e pagode', 'Forró', 'Funk e rap'] as const) {
    const state = game.initial({ ...context, category, rounds: 5, settings: { difficulty: 'Médio' } })
    const tracks = localMusicProvider.challenges(category)
    assert.equal(new Set(state.sequence).size, 5)
    assert.ok(state.sequence.every(id => tracks.some(track => track.id === id && track.level === 'Médio')))
  }
})

test('dicas são privadas e a ordem dos acertos determina a pontuação', () => {
  let state = game.initial(context)
  const answer = state.sequence[0]
  const incorrect = state.choices.find((choice) => choice !== answer)!
  assert.equal(state.choices.length, 4)
  assert.ok(game.view(state, 'p0').audioKey)
  assert.equal(game.act(state, { playerId: 'p0', id: 'guess', value: 'não existe', now: 1 }), state)
  assert.equal(game.act(state, { playerId: 'p1', id: 'timeout', now: 1 }), state)
  state = game.act(state, { playerId: 'p0', id: 'hint', now: 1 })
  assert.equal(game.view(state, 'p0').notes?.length, 3)
  assert.equal(game.view(state, 'p1').notes?.length, 1)
  state = game.act(state, { playerId: 'p0', id: 'guess', value: answer, now: 2 })
  assert.equal(game.view(state, 'p1').entries, undefined)
  assert.equal(game.act(state, { playerId: 'p0', id: 'guess', value: incorrect, now: 3 }), state)
  state = game.act(state, { playerId: 'p1', id: 'guess', value: answer, now: 4 })
  state = game.act(state, { playerId: 'p2', id: 'guess', value: incorrect, now: 5 })
  assert.equal(state.phase, 'reveal')
  assert.deepEqual(state.scores, { p0: 95, p1: 110, p2: 0 })
  assert.equal(game.view(state, 'p2').entries?.length, 3)
  state = game.act(state, { playerId: 'p0', id: 'continue', now: 6 })
  assert.equal(state.round, 2)
  assert.equal(state.phase, 'listen')
  assert.notEqual(state.sequence[1], answer)
  assert.equal(game.act(state, { playerId: 'p0', id: 'timeout', now: 7 }).complete, true)
})

test('dez participantes jogam em modo de dificuldade e gênero definidos', () => {
  const state = game.initial({
    ...context,
    players: Array.from({ length: 10 }, (_, avatar) => ({ id: 'p' + avatar, name: 'Jogador ' + avatar, avatar })),
    category: 'Gospel',
    settings: { hints: false, difficulty: 'Médio' },
  })
  const first = localMusicProvider.challenges('Gospel').find((track) => track.id === state.sequence[0])
  assert.equal(first?.level, 'Médio')
  assert.ok(!game.view(state, 'p0').actions?.some((action) => action.id === 'hint'))
  const final = state.players.reduce(
    (current, player, now) => game.act(current, { playerId: player.id, id: 'guess', value: state.sequence[0], now }),
    state,
  )
  assert.equal(final.phase, 'reveal')
  assert.equal(final.scores.p9, 30)
})
