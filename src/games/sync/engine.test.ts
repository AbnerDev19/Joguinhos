import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameContext } from '../core';
import { syncQuestions } from './content';
import { game } from './index';

function context(count = 3, rounds = 1, pairing: 'fixed' | 'random' = 'fixed'): GameContext {
  return {
    players: Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `Pessoa ${index}`, avatar: index })),
    rounds, seconds: 30, category: '', seed: 734, settings: { pairing }, customContent: [],
  };
}

test('guarda as respostas até a revelação e ignora acentos, espaços e pontuação', () => {
  let state = game.initial(context(2));
  const [left, right] = state.pairs[0].players;
  state = game.act(state, { playerId: left, id: 'answer', value: 'Pão  de Queijo!', now: 1 });
  assert.doesNotMatch(JSON.stringify(game.view(state, right)), /Pão/);
  assert.equal(game.act(state, { playerId: left, id: 'answer', value: 'Outro', now: 2 }), state);
  state = game.act(state, { playerId: right, id: 'answer', value: 'pao de queijo', now: 2 });
  assert.equal(state.mode, 'result');
  assert.equal(state.scores[left], 10);
  assert.equal(state.scores[right], 10);
  assert.equal(game.view(state, left).title, '100% de sintonia');
  state = game.act(state, { playerId: left, id: 'next', now: 3 });
  assert.equal(state.complete, true);
  assert.ok(game.view(state, right).entries?.[0].value.includes('1/1'));
});

test('validação coletiva exige maioria e impede votos duplicados', () => {
  function disputed() {
    let state = game.initial(context());
    const [left, right] = state.pairs[0].players;
    state = game.act(state, { playerId: left, id: 'answer', value: 'Bergamota', now: 1 });
    state = game.act(state, { playerId: right, id: 'answer', value: 'Mexerica', now: 2 });
    assert.equal(state.mode, 'validate');
    return state;
  }

  let state = disputed();
  state = game.act(state, { playerId: 'p0', id: 'vote', value: 'yes', now: 3 });
  assert.equal(game.act(state, { playerId: 'p0', id: 'vote', value: 'no', now: 3 }), state);
  state = game.act(state, { playerId: 'p1', id: 'vote', value: 'yes', now: 4 });
  state = game.act(state, { playerId: 'p2', id: 'vote', value: 'no', now: 5 });
  assert.equal(state.mode, 'result');
  assert.equal(Object.values(state.scores).reduce((a, b) => a + b), 20);

  const partial = game.act(disputed(), { playerId: 'p0', id: 'vote', value: 'yes', now: 3 });
  assert.deepEqual(Object.values(game.act(partial, { playerId: 'p0', id: 'timeout', now: 5 }).scores), [0, 0, 0]);
});

test('faz rodízio ímpar sem repetir folgas antes de passar por todos', () => {
  for (const count of [3, 5, 7, 9]) {
    for (const pairing of ['fixed', 'random'] as const) {
      const setup = context(count, count, pairing);
      let state = game.initial(setup);
      assert.deepEqual(game.initial(setup), state);
      const idle = new Set();
      for (let round = 1; round <= count; round += 1) {
        idle.add(state.idle);
        const active = state.pairs.flatMap((pair) => pair.players);
        assert.equal(new Set(active).size, count - 1);
        assert.ok(!active.includes(state.idle ?? ''));
        state = game.act(state, { playerId: 'p0', id: 'timeout', now: 1 });
        state = game.act(state, { playerId: 'p0', id: 'next', now: 2 });
      }
      assert.equal(state.complete, true);
      assert.equal(idle.size, count);
    }
  }
});

test('tem 200 perguntas distintas para duplas', () => {
  const prompts = Object.values(syncQuestions).flat();
  assert.equal(prompts.length, 200);
  assert.equal(new Set(prompts).size, prompts.length);
});
