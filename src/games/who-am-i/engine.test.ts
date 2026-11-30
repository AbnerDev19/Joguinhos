import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameContext } from '../core';
import { identities } from './content';
import { game } from './index';

const ctx: GameContext = {
  players: ['A', 'B', 'C'].map((id, avatar) => ({ id, name: id, avatar })),
  rounds: 1,
  seconds: 30,
  category: 'Animais',
  seed: 23,
  customContent: [],
  settings: {},
};

test('Quem sou eu? protege identidades, resolve empate e desconta dicas e tentativas', () => {
  let state = game.initial(ctx);
  const send = (playerId: string, id: string, value?: string) => {
    state = game.act(state, { playerId, id, value, now: 0 });
  };
  const a = state.assignments[0].A.text;
  const view = game.view(state, 'A');
  assert.ok(!JSON.stringify(view).includes(a));
  assert.ok(game.view(state, 'B').entries?.some((entry) => entry.value === a));

  send('A', 'hint');
  assert.match(game.view(state, 'A').secret ?? '', /animais/);
  assert.equal(game.view(state, 'B').secret, undefined);
  send('A', 'ask', 'Eu tenho cauda?');
  send('A', 'reply', 'yes');
  send('B', 'reply', 'yes');
  send('B', 'reply', 'yes');
  assert.equal(state.phase, 'ask-group');
  send('C', 'reply', 'no');
  assert.match(state.active.feedback, /dividido/);

  send('A', 'guess', 'Palpite de teste');
  send('A', 'guess', a);
  assert.equal(state.scores.A, 5);
  assert.equal(state.phase, 'turn-end');
  send('B', 'next-turn');
  assert.equal(state.turnIndex, 1);
  send('A', 'timeout');
  send('C', 'next-turn');
  send('A', 'timeout');
  send('A', 'next-turn');
  assert.equal(state.phase, 'results');
  send('A', 'next-round');
  assert.equal(state.complete, true);
});

test('Quem sou eu? sorteia identidades únicas por rodada para dez pessoas', () => {
  const players = Array.from({ length: 10 }, (_, i) => ({ id: String(i), name: 'Jogador ' + i, avatar: i }));
  const states = game.initial({ ...ctx, players, rounds: 6, category: 'Objetos' }).assignments;
  for (const state of states) {
    assert.equal(new Set(Object.values(state).map((identity) => identity.text)).size, 10);
  }
  const bank = Object.values(identities).flat();
  assert.equal(new Set(bank).size, 208);
});
