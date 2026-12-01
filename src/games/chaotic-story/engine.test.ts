import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameContext } from '../core';
import { storyPrompts } from './content';
import { game } from './index';

function context(count: number): GameContext {
  return {
    players: Array.from({ length: count }, (_, index) => ({ id: `p${index}`, name: `Pessoa ${index}`, avatar: index })),
    rounds: 2, seconds: 45, category: 'Mistério', seed: 317, settings: {}, customContent: [],
  };
}

test('só a pessoa da vez recebe contexto e pode escrever', () => {
  let state = game.initial(context(4));
  const first = state.authorOrder[0];
  const next = state.authorOrder[1];
  assert.ok(game.view(state, first).secret);
  assert.equal(game.view(state, next).secret, undefined);
  const opening = 'Segredo que precisa desaparecer do contexto das outras pessoas, antes de abrir a porta, olhar o mapa dobrado e escutar a chuva bater no chão.';
  assert.equal(game.act(state, { playerId: next, id: 'write', value: opening, now: 1 }), state);
  state = game.act(state, { playerId: first, id: 'write', value: opening, now: 1 });
  assert.equal(game.view(state, first).secret, undefined);
  const recentContext = game.view(state, next).secret;
  assert.ok(recentContext?.includes('escutar a chuva'));
  assert.ok(!recentContext?.includes('Segredo'));
});

test('permite pular por tempo, revela por trecho e compartilha todas as histórias', () => {
  let state = game.initial(context(5));
  assert.equal(state.genre, 'Mistério');
  const firstAuthor = state.authorOrder[0];
  for (let round = 1; round <= 2; round += 1) {
    for (let turn = 0; turn < state.players.length; turn += 1) {
      const author = state.players.find((player) => game.view(state, player.id).actions?.[0]?.id === 'write');
      assert.ok(author);
      if (round === 2 && turn === 0) assert.notEqual(author.id, firstAuthor);
      state = game.act(state, { playerId: author.id, id: turn === 2 ? 'timeout' : 'write', value: `Rodada ${round}, trecho ${turn + 1}`, now: 1 });
    }
    assert.equal(game.view(state, firstAuthor).entries?.length, 1);
    assert.equal(game.view(state, firstAuthor).shareText, undefined);
    for (let count = 1; count <= state.players.length; count += 1) {
      assert.equal(game.view(state, firstAuthor).entries?.length, count);
      state = game.act(state, { playerId: firstAuthor, id: 'next', now: 2 });
    }
  }
  const finalView = game.view(state, firstAuthor);
  assert.equal(state.complete, true);
  assert.ok(finalView.shareText?.includes('Rodada 1, trecho 1'));
  assert.ok(finalView.shareText?.includes('Rodada 2, trecho 5'));
  assert.equal(finalView.entries?.filter(({ value }) => value === 'Passou a vez').length, 2);
  assert.deepEqual(Object.values(state.scores), new Array(5).fill(0));
});

test('tem cem premissas distintas distribuídas por gênero', () => {
  const prompts = Object.values(storyPrompts).flat();
  assert.equal(prompts.length, 108);
  assert.equal(new Set(prompts).size, prompts.length);
});
