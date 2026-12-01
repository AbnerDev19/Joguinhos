import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { GameContext } from '../core';
import { triviaCategories } from './content';
import { game } from './index';

const ctx: GameContext = {
  players: ['A', 'B', 'C'].map((id, avatar) => ({ id, name: id, avatar })),
  rounds: 1,
  seconds: 30,
  category: 'Natureza',
  seed: 19,
  customContent: [],
  settings: {},
};

test('Mentira convincente reúne invenções iguais e impede que os autores votem nelas', () => {
  let state = game.initial(ctx);
  const send = (playerId: string, id: string, value?: string) => {
    state = game.act(state, { playerId, id, value, now: 0 });
  };
  assert.equal(game.act(state, { playerId: 'A', id: 'lie', value: state.prompts[0].answer, now: 0 }), state);
  send('A', 'lie', 'Mangá');
  send('B', 'lie', 'Manga!');
  send('C', 'lie', 'Batata');

  const duplicate = state.options.find((option) => option.text === 'Mangá');
  assert.deepEqual(duplicate?.authors, ['A', 'B']);
  assert.equal(state.options.length, 3);
  assert.equal(game.view(state, 'B').actions?.[0].options?.some((option) => option.value === duplicate?.id), false);

  const voting = state;
  send('A', 'vote', duplicate?.id);
  assert.equal(state, voting);
  send('A', 'vote', 'truth');
  send('B', 'vote', 'truth');
  send('C', 'vote', duplicate?.id);
  assert.equal(state.phase, 'results');
  assert.deepEqual(state.scores, { A: 3, B: 3, C: 0 });
  assert.match(game.view(state, 'C').entries?.find((entry) => entry.label.includes('A, B'))?.value ?? '', /1 voto/);
  send('C', 'next');
  assert.equal(state.complete, true);
});

test('Mentira convincente avança com prazo vencido, mantém a pontuação e tem cem perguntas', () => {
  let state = game.initial({ ...ctx, rounds: 2 });
  for (const id of ['timeout', 'timeout', 'next']) {
    state = game.act(state, { playerId: 'A', id, now: 0 });
  }
  assert.equal(state.phase, 'write');
  assert.equal(state.round, 2);
  assert.deepEqual(state.scores, { A: 0, B: 0, C: 0 });
  const questions = Object.values(triviaCategories).flat().map((prompt) => prompt.question);
  assert.equal(new Set(questions).size, 106);
});
