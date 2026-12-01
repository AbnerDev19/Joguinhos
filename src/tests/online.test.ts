import assert from 'node:assert/strict';
import test from 'node:test';
import { onlineCommand, RoomError, type OnlineStore, type StoredRoom } from '../services/onlineServer';

function memory() {
  const rooms = new Map<string, StoredRoom>();
  const store: OnlineStore = {
    load: async code => structuredClone(rooms.get(code)),
    create: async room => {
      if (rooms.has(room.code)) return false;
      rooms.set(room.code, structuredClone(room));
      return true;
    },
    replace: async (room, revision) => {
      if (rooms.get(room.code)?.revision !== revision) return false;
      rooms.set(room.code, structuredClone(room));
      return true;
    },
  };
  return { rooms, send: (request: Record<string, unknown>) => onlineCommand(store, request) };
}

test('dois celulares jogam Sintonia, sem acesso às respostas antes da revelação', async () => {
  const { send, rooms } = memory();
  const host = await send({ action: 'create', name: 'Ana' });
  const code = host.room.code;
  const guest = await send({ action: 'join', name: 'Léo', code });
  assert.ok(host.token && guest.token && host.token !== guest.token);
  assert.ok(!JSON.stringify(rooms.get(code)).includes(host.token));
  await assert.rejects(send({ action: 'view', code, token: '0'.repeat(64) }), { status: 403 });
  await assert.rejects(send({ action: 'start', code, token: guest.token }), { status: 409 });
  const first = await send({ action: 'start', code, token: host.token });
  assert.equal(first.room.round, 1);
  const play = (token: string, phase: string, round: number, move: string, value?: string) =>
    send({ action: 'play', code, token, phase, round, move, value });
  const a = await play(host.token, 'answer', 1, 'answer', 'Café');
  assert.equal(a.room.view?.entries, undefined);
  const b = await send({ action: 'view', code, token: guest.token });
  assert.ok(!JSON.stringify(b).includes('Café'));
  const result = await play(guest.token, 'answer', 1, 'answer', 'cafe');
  assert.match(result.room.view?.title ?? '', /100%/);
  await play(host.token, 'result', 1, 'next');
  await assert.rejects(play(host.token, 'answer', 1, 'answer', 'Enviada com atraso'), RoomError);
  await Promise.all([play(host.token, 'answer', 2, 'answer', 'Ônibus'), play(guest.token, 'answer', 2, 'answer', 'onibus')]);
  await play(host.token, 'result', 2, 'next');
  await Promise.all([play(host.token, 'answer', 3, 'answer', 'Mar'), play(guest.token, 'answer', 3, 'answer', 'mar')]);
  const end = await play(host.token, 'result', 3, 'next');
  assert.equal(end.room.finished, true);
  assert.match(end.room.view?.title ?? '', /Ranking/);
});

test('a sala guarda o jogo e as rodadas, e a votação em grupo revela só a contagem', async () => {
  const { send } = memory();
  const a = await send({ action: 'create', name: 'Ana', gameId: 'most-likely', rounds: 5 });
  const code = a.room.code;
  const b = await send({ action: 'join', name: 'Bia', code });
  assert.equal(b.room.gameId, 'most-likely');
  assert.equal(b.room.rounds, 5);
  await assert.rejects(send({ action: 'start', code, token: a.token }), { status: 409 });
  const c = await send({ action: 'join', name: 'Cris', code });
  const started = await send({ action: 'start', code, token: a.token });
  assert.equal(started.room.players.length, 3);
  const [ana, bia, cris] = started.room.players;
  const vote = (token: string | undefined, value: string) => send({
    action: 'play', code, token, move: 'vote', phase: 'vote', round: 1, value,
  });
  await assert.rejects(vote(a.token, ana.id), { status: 422 });
  await vote(a.token, bia.id);
  const hidden = await send({ action: 'view', code, token: b.token });
  assert.equal(hidden.room.view?.entries, undefined);
  await vote(b.token, cris.id);
  const result = await vote(c.token, bia.id);
  assert.equal(result.room.view?.result, true);
  assert.equal(result.room.view?.entries?.[0]?.playerId, bia.id);
  assert.match(result.room.view?.entries?.[0]?.value ?? '', /2 votos/);
  assert.equal(result.room.finished, false);
});
