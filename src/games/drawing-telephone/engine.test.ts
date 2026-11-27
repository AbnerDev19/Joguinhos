import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Drawing, GameContext } from '../core';
import { drawingSuggestions } from './content';
import { game } from './index';

function context(count = 4): GameContext {
  return {
    players: Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `Pessoa ${index}`, avatar: index })),
    rounds: 1, seconds: 30, category: '', seed: 123, settings: {}, customContent: [],
  };
}

const sketch: Drawing = { strokes: [{ color: '#137D68', width: 0.02, points: [{ x: 0.15, y: 0.24 }, { x: 0.4, y: 0.6 }] }] };

test('gira as sequências sem divulgar etapas anteriores', () => {
  let state = game.initial(context());
  for (const { id } of state.players) {
    state = game.act(state, { playerId: id, id: 'submit', value: `Frase de ${id}`, now: 1 });
  }
  assert.equal(state.phase, 'pass-1');
  assert.equal(game.view(state, 'p1').secret, 'Frase de p0');
  assert.equal(game.view(state, 'p3').secret, 'Frase de p2');
  assert.equal(game.view(state, 'visitante').secret, undefined);

  const invalid: Drawing = { strokes: [{ color: '#137D68', width: 0.02, points: [{ x: -0.1, y: 0.5 }] }] };
  assert.equal(game.act(state, { playerId: 'p1', id: 'submit', value: invalid, now: 2 }), state);
  const first = game.act(state, { playerId: 'p1', id: 'submit', value: sketch, now: 2 });
  assert.equal(game.act(first, { playerId: 'p1', id: 'submit', value: sketch, now: 2 }), first);
  state = first;
  for (const { id } of state.players.filter((player) => player.id !== 'p1')) {
    state = game.act(state, { playerId: id, id: 'submit', value: sketch, now: 3 });
  }
  const next = game.view(state, 'p2');
  assert.deepEqual(next.drawing, sketch);
  assert.equal(next.secret, undefined);
  assert.equal(next.entries, undefined);
  assert.equal(state.chains[0].length, 2);
  assert.equal(state.chains[0][1].playerId, 'p1');
});

test('termina sequências para 4 a 10 pessoas mesmo com faltas', () => {
  for (let playerCount = 4; playerCount <= 10; playerCount += 1) {
    let state = game.initial(context(playerCount));
    assert.deepEqual(state, game.initial(context(playerCount)));
    for (let step = 0; step < playerCount; step += 1) {
      state = game.act(state, { playerId: 'p0', id: 'timeout', now: -1 });
    }
    assert.equal(state.mode, 'reveal');
    assert.equal(state.chains.length, playerCount);
    for (const chain of state.chains) {
      assert.equal(chain.length, playerCount);
      assert.equal(new Set(chain.map((turn) => turn.playerId)).size, playerCount);
    }
    for (let step = 0; step < playerCount ** 2; step += 1) {
      state = game.act(state, { playerId: 'p0', id: 'next', now: -1 });
    }
    assert.equal(state.complete, true);
    const album = game.view(state, 'p0');
    assert.equal(album.entries?.length, playerCount ** 2);
    assert.ok(album.shareText?.includes('Sem desenho'));
    assert.deepEqual(Object.values(state.scores), new Array(playerCount).fill(0));
  }
});

test('tem 150 sugestões distintas de desenho', () => {
  const prompts = Object.values(drawingSuggestions).flat();
  assert.equal(prompts.length, 150);
  assert.equal(new Set(prompts).size, prompts.length);
});
