import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize, type GameContext } from '../core'
import { game, initialImpostor, impostorPrivateCard, impostorPrivateClue, maxImpostors, seenImpostorPlayers } from './index'
import { answerFormat, wordsIn } from './words'

function context(playerCount = 3, rounds = 1): GameContext {
  return {
    players: Array.from({ length: playerCount }, (_, index) => ({ id: `p${index}`, name: `Jogador ${index + 1}`, avatar: index })),
    seconds: 40, seed: 17, rounds, category: '', settings: {}, customContent: [],
  }
}

test('o catálogo tem cartões distintos e temas de filmes e perguntas', () => {
  const words = wordsIn('').map(normalize)
  assert.equal(words.length, 414)
  assert.equal(new Set(words).size, words.length)
  assert.ok(wordsIn('Animais').includes('Capivara'))
  assert.ok(wordsIn('Filmes').includes('Shrek'))
})

test('cada jogador vê só seu segredo e confirma sem digitar uma dica', () => {
  let state = game.initial(context())
  const impostor = state.impostors[0]
  const investigator = state.players.find(player => player.id !== impostor)!.id
  assert.ok(game.view(state, investigator).secret?.includes(state.word))
  assert.equal(game.view(state, impostor).secret, 'Impostor')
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
  assert.equal(game.view(state, investigator).entries?.length, state.players.length)
})

test('só impostores recebem uma dica sem receber o cartão secreto', () => {
  const state = { ...game.initial({ ...context(), category: 'Filmes' }), word: 'Shrek' }
  const [impostor] = state.impostors
  const investigator = state.players.find(player => player.id !== impostor)!.id
  assert.equal(impostorPrivateClue(state, impostor), 'Animação')
  assert.equal(impostorPrivateClue(state, investigator), undefined)
  assert.equal(impostorPrivateClue({ ...state, phase: 'result' }, impostor), undefined)
  assert.equal(impostorPrivateCard(state, impostor), 'Impostor')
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

test('sorteia o primeiro a falar entre todos, inclusive impostores, mesmo em partidas antigas', () => {
  const setup = context(10)
  const starters = new Set<string>()
  let impostorStarted = false
  for (let seed = 0; seed < 300; seed++) {
    let state = game.initial({ ...setup, seed, settings: { debateStarter: 2, impostors: 4 } })
    for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 0 })
    const drawn = game.view(state, 'p0')
    const saved = { ...state, debateStarter: 2 }
    assert.deepEqual(game.view(saved, 'p0'), drawn)
    const orderedIds = drawn.entries!.map(entry => entry.playerId)
    const first = orderedIds[0]!
    starters.add(first)
    impostorStarted ||= state.impostors.includes(first)
    assert.equal(new Set(orderedIds).size, setup.players.length)
    assert.match(drawn.description ?? '', /começa/)
    assert.equal(drawn.secret, undefined)
  }
  assert.equal(starters.size, setup.players.length)
  assert.equal(impostorStarted, true)
})

test('exclui os impostores da rodada anterior, mas permite que voltem duas rodadas depois', () => {
  let returnedOnThird = false
  for (let seed = 0; seed < 40; seed++) {
    const setup = { ...context(10, 3), seed, settings: { impostors: 4 } }
    let state = game.initial(setup)
    const first = state.impostors
    for (let round = 1; round < 3; round++) {
      const previous = state.impostors
      for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 0 })
      const result = game.act(state, { playerId: 'p0', id: 'reveal-roles', now: 1 })
      state = game.act(result, { playerId: 'p0', id: 'next', now: 2 })
      assert.equal(state.impostors.length, 4)
      assert.ok(state.impostors.every(id => !previous.includes(id)))
    }
    returnedOnThird ||= state.impostors.some(id => first.includes(id))
    assert.ok(initialImpostor(setup, state.impostors).impostors.every(id => !state.impostors.includes(id)))
  }
  assert.equal(returnedOnThird, true)
})

test('consulta o cartão no debate e só o dono revela os papéis após a votação em voz alta', () => {
  let state = game.initial(context(5, 2))
  const [host, guest] = state.players
  assert.equal(game.act(state, { playerId: host.id, id: 'reveal-roles', now: 0 }), state)
  const before = state.players.map(player => impostorPrivateCard(state, player.id))
  for (const [index, player] of state.players.entries()) {
    state = game.act(state, { playerId: player.id, id: 'seen', now: 1 })
    assert.equal(seenImpostorPlayers(state).length, index + 1)
  }
  assert.deepEqual(state.players.map(player => impostorPrivateCard(state, player.id)), before)
  assert.equal(game.view(state, guest.id).secret, undefined)
  assert.deepEqual(game.view(state, guest.id).actions, [])
  assert.equal(game.act(state, { playerId: guest.id, id: 'reveal-roles', now: 2 }), state)
  assert.equal(game.act(state, { playerId: host.id, id: 'begin-vote', now: 2 }), state)
  assert.equal(game.act(state, { playerId: host.id, id: 'timeout', now: 2 }), state)
  const result = game.act(state, { playerId: host.id, id: 'reveal-roles', now: 2 })
  assert.equal(result.phase, 'result')
  assert.equal(result.complete, false)
  assert.equal(impostorPrivateCard(result, guest.id), undefined)
  assert.deepEqual(game.view(result, host.id).entries?.filter(entry => entry.value === 'Impostor').map(entry => entry.playerId), state.impostors)
  assert.ok(game.view(result, host.id).description?.includes(state.word))
  assert.equal(game.act(result, { playerId: guest.id, id: 'next', now: 3 }), result)
  const next = game.act(result, { playerId: host.id, id: 'next', now: 3 })
  assert.equal(next.round, 2)
  assert.deepEqual(seenImpostorPlayers(next), [])
})

test('retoma uma votação antiga para revelar no fluxo novo', () => {
  const state = game.initial(context())
  const [host] = state.players
  const paused = { ...state, phase: 'vote' as const }
  assert.equal(game.view(paused, host.id).title, 'Hora de discutir')
  const result = game.act(paused, { playerId: host.id, id: 'reveal-roles', now: 1 })
  assert.equal(result.complete, true)
})

test('troca filmes por uma pergunta e mantém o enunciado privado', () => {
  let state = game.initial({ ...context(3, 3), category: 'Filmes' })
  assert.ok(wordsIn('Filmes').includes(state.word))
  const host = state.players[0].id
  for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 0 })
  const result = game.act(state, { playerId: host, id: 'reveal-roles', now: 1 })
  const change = { playerId: host, id: 'next', value: 'Perguntas: com que idade?', now: 2 }
  assert.equal(game.act(result, { ...change, value: 'desconhecido' }), result)
  state = game.act(result, change)
  assert.equal(state.round, 2)
  assert.match(state.word, /^Com quantos anos /)
  assert.equal(answerFormat(state.word), 'Respondam com uma idade.')
  const investigator = state.players.find(player => !state.impostors.includes(player.id))!
  assert.equal(impostorPrivateCard(state, investigator.id), state.word)
  assert.equal(impostorPrivateCard(state, state.impostors[0]), 'Impostor')
  for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 3 })
  assert.ok(!JSON.stringify(game.view(state, host)).includes(state.word))
  const revealed = game.act(state, { playerId: host, id: 'reveal-roles', now: 4 })
  const next = game.act(revealed, { playerId: host, id: 'next', now: 5 })
  assert.match(next.word, /^Com quantos anos /)
  assert.notEqual(next.word, state.word)
})

test('permite aumentar a quantidade de impostores quando o grupo cresce', () => {
  assert.deepEqual([3, 4, 5, 6, 7, 8, 9, 10].map(maxImpostors), [1, 1, 2, 2, 3, 3, 4, 4])
  const small = game.initial({ ...context(4), settings: { impostors: 2 } })
  const large = game.initial({ ...context(5), settings: { impostors: 2 } })
  assert.equal(small.impostors.length, 1)
  assert.equal(large.impostors.length, 2)
  assert.ok(large.impostors.every(id => game.view(large, id).secret === 'Impostor'))
})

test('revela os quatro impostores sorteados em um grupo de dez jogadores', () => {
  let state = game.initial({ ...context(10), settings: { impostors: 4 } })
  for (const { id } of state.players) state = game.act(state, { playerId: id, id: 'seen', now: 0 })
  const host = state.players[0].id
  state = game.act(state, { playerId: host, id: 'reveal-roles', now: 1 })
  assert.equal(state.complete, true)
  assert.equal(game.view(state, host).entries?.filter(entry => entry.value === 'Impostor').length, 4)
})
