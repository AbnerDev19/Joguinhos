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
