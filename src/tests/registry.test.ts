import assert from 'node:assert/strict';
import test from 'node:test';
import type { GameAction, GameContext, GameModule, GameState } from '../games/core';
import { gameRegistry, games } from '../games/registry';
import type { MatchRecord, Room } from '../services/contracts';
import { authService, chooseLineup, historyService, roomService, scoreService } from '../services/mock';

function contextFor(game: GameModule<GameState>, count: number): GameContext {
  return {
    players: Array.from({ length: count }, (_, avatar) => ({
      id: `jogador-${avatar + 1}`, name: `Jogador ${avatar + 1}`, avatar,
    })),
    seed: 74531,
    rounds: 2,
    seconds: 20,
    category: '',
    settings: Object.fromEntries(game.settings?.map(({ id, defaultValue }) => [id, defaultValue]) ?? []),
    customContent: [],
  };
}

function advance(game: GameModule<GameState>, state: GameState, now: number) {
  const views = state.players.map(({ id: playerId }) => ({ playerId, view: game.view(state, playerId) }));
  for (const { view } of views) assert.ok(view.title.trim(), `${game.id} deve identificar a fase ${state.phase}`);

  const choices: GameAction[] = [];
  if (views.some(({ view }) => view.timeLimit && view.timeLimit > 0)) {
    choices.push({ id: 'timeout', playerId: state.players[0].id, now });
  }
  for (const { playerId, view } of views) {
    for (const action of view.actions ?? []) {
      if (action.kind === 'button') choices.push({ id: action.id, playerId, now });
      if (action.kind === 'choice') {
        for (const { value } of action.options ?? []) choices.push({ id: action.id, value, playerId, now });
      }
    }
  }

  const saved = JSON.stringify(state);
  for (const action of choices) {
    const next = game.act(state, action);
    assert.equal(JSON.stringify(state), saved, `${game.id} alterou o estado anterior`);
    if (next !== state) return { next, action };
  }
  return assert.fail(`${game.id} parou na fase ${state.phase} da rodada ${state.round}`);
}

test('o registro contém os onze jogos e seus módulos', () => {
  assert.equal(games.length, 11);
  assert.equal(Object.keys(gameRegistry).length, games.length);
  for (const game of games) assert.equal(gameRegistry[game.id], game);
});

for (const game of games) {
  for (const count of new Set([game.minPlayers, 10])) {
    test(`${game.title} conclui e reproduz a partida com ${count} jogadores`, () => {
      const context = contextFor(game, count);
      const initial = game.initial(context);
      assert.deepEqual(game.initial(contextFor(game, count)), initial);
      assert.equal(initial.round, 1);
      assert.deepEqual(initial.players, context.players);
      let state = initial;
      const actions: GameAction[] = [];
      while (!state.complete && actions.length < 512) {
        const { next, action } = advance(game, state, (actions.length + 1) * context.seconds * 1000);
        state = next;
        actions.push(action);
      }

      assert.ok(state.complete, `${game.id} excedeu o limite de etapas`);
      assert.deepEqual(state.players, context.players);
      assert.deepEqual(Object.keys(state.scores).sort(), context.players.map(player => player.id).sort());
      assert.ok(Object.values(state.scores).every(Number.isFinite));
      const replay = actions.reduce((current, action) => game.act(current, action), game.initial(contextFor(game, count)));
      assert.deepEqual(replay, state);
      assert.equal(game.act(state, { playerId: context.players[0].id, id: 'timeout', now: 20_000_000 }), state);
    });
  }
}

test('modos de sala filtram jogos elegíveis e mantêm ordem de sequências personalizadas', () => {
  const profile = authService.createProfile('Bia', 0);
  const room = roomService.create(profile, 'Noite de jogos', 'sleeping-city');
  const eligible = games.filter(game => game.minPlayers <= 3).map(game => game.id);
  const withMode = (mode: Room['settings']['mode']): Room => ({ ...room, settings: { ...room.settings, mode } });
  assert.deepEqual(chooseLineup(room, eligible, 19), []);
  assert.deepEqual(chooseLineup({ ...room, gameId: 'stop' }, eligible, 19), ['stop']);
  const marathon = chooseLineup(withMode('maratona'), eligible, 19);
  assert.equal(new Set(marathon).size, 4);
  assert.ok(marathon.every(id => eligible.includes(id)));
  assert.deepEqual(chooseLineup(withMode('maratona'), eligible, 19), marathon);
  assert.deepEqual(chooseLineup(withMode('aleatorio'), eligible, 19), marathon.slice(0, 1));
  const custom = withMode('personalizado');
  custom.settings.sequence = ['stop', 'sleeping-city', 'impostor', 'stop'];
  assert.deepEqual(chooseLineup(custom, eligible, 19), ['stop', 'impostor', 'stop']);
});

test('placar normaliza a rodada quando há maratona e histórico rejeita duplicatas', () => {
  const scores = { local: 70, convidado: 5 };
  const awards = { local: 8, convidado: 2 };
  assert.deepEqual(scoreService.summarize(scores, awards, false), { local: 78, convidado: 7 });
  assert.deepEqual(scoreService.summarize(scores, awards, true), { local: 170, convidado: 30 });
  assert.deepEqual(scoreService.summarize(scores, {}, true), scores);

  const record: MatchRecord = { id: 'rodada-7', gameIds: ['impostor'], players: [], scores, endedAt: 7 };
  const first = historyService.add([], record);
  assert.deepEqual(first, [record]);
  assert.equal(historyService.add(first, { ...record, endedAt: 8 }), first);
  const second = { ...record, id: 'rodada-8', endedAt: 8 };
  assert.deepEqual(historyService.add(first, second), [second, record]);
});
