import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameContext } from '../core';
import { stopCategories } from './content';
import { game } from './index';

const ctx: GameContext = {
  players: ['A', 'B', 'C'].map((id, avatar) => ({ id, name: id, avatar })),
  rounds: 1,
  seconds: 30,
  category: 'Geral',
  seed: 7,
  customContent: ['Nome de rua', 'Comida inventada', 'NOME DE RUA'],
  settings: { categoryCount: 2 },
};

test('Stop diferencia repetições, aceita revisão coletiva e aplica a letra da rodada', () => {
  let state = game.initial(ctx);
  const send = (playerId: string, id: string, value?: string | Record<string, string>) => {
    state = game.act(state, { playerId, id, value, now: 0 });
  };
  const letter = state.letters[0];
  const wrongLetter = letter === 'Z' ? 'W' : 'Z';
  assert.deepEqual(state.categories, ['Nome de rua', 'Comida inventada']);

  send('A', 'submit', { '0': letter + 'á', '1': letter + 'ab' });
  send('B', 'submit', { '0': letter + 'A', '1': wrongLetter + 'aa' });
  send('C', 'submit', { '0': letter + 'bb', '1': letter + 'cc' });
  assert.equal(state.phase, 'review');
  const candidate = state.candidates.find((item) => item.text === letter + 'cc');

  send('A', 'flag', candidate?.id);
  send('B', 'flag', candidate?.id);
  send('A', 'review');
  send('B', 'review');
  send('C', 'review');
  assert.equal(state.phase, 'results');
  assert.deepEqual(state.scores, { A: 15, B: 5, C: 10 });
  send('A', 'next');
  assert.equal(state.complete, true);
});

test('Stop fecha o formulário de todas as pessoas quando alguém usa STOP', () => {
  let state = game.initial(ctx);
  const letter = state.letters[0];
  state = game.act(state, { playerId: 'A', id: 'submit', value: { '0': letter + 'ab' }, now: 0 });
  state = game.act(state, { playerId: 'A', id: 'stop', now: 1 });
  const review = state;
  state = game.act(state, { playerId: 'B', id: 'submit', value: { '0': letter + 'ba' }, now: 2 });
  assert.equal(state, review);
  state = game.act(state, { playerId: 'A', id: 'timeout', now: 3 });
  assert.deepEqual(state.scores, { A: 10, B: 0, C: 0 });
  assert.equal(new Set(stopCategories).size, 48);
});

test('Stop salva o formulário atual antes de fechar a escrita do grupo', () => {
  let state = game.initial(ctx);
  const letter = state.letters[0];
  const action = game.view(state, 'A').actions?.[0];
  assert.equal(action?.secondary?.id, 'stop');
  state = game.act(state, { playerId: 'A', id: 'stop', value: { '0': letter + 'ab' }, now: 0 });
  assert.equal(state.phase, 'review');
  assert.equal(state.submissions.A['0'], letter + 'ab');
  assert.equal(state.submissions.B, undefined);
  state = game.act(state, { playerId: 'A', id: 'timeout', now: 1 });
  assert.deepEqual(state.scores, { A: 10, B: 0, C: 0 });
});
