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

test('Impostor online mantém o cartão privado e libera uma resposta por turno após a contagem', async context => {
  context.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const { send } = memory();
  const host = await send({ action: 'create', name: 'Ana', gameId: 'impostor' });
  const code = host.room.code;
  const guests = await Promise.all(['Bia', 'Cris'].map(name => send({ action: 'join', code, name })));
  const tokens = [host, ...guests].map(member => member.token);
  const view = (token: string | undefined) => send({ action: 'view', code, token });
  const play = (token: string | undefined, phase: string, move: string, value?: string) =>
    send({ action: 'play', code, token, phase, round: 1, move, value });
  const start = await send({ action: 'start', code, token: host.token });
  assert.equal(start.room.phase, 'reveal');
  const players = await Promise.all(tokens.map(view));
  const cards = players.map(({ room }) => room.view?.secret);
  assert.equal(cards.filter(card => card === 'Impostor').length, 1);
  assert.equal(new Set(cards).size, 2);
  const impostor = players[cards.indexOf('Impostor')].room.view;
  assert.ok(impostor?.notes?.some(note => note.startsWith('Sua dica:')));
  await Promise.all(tokens.map(token => play(token, 'reveal', 'seen')));

  const turns = new Set<number>();
  for (let turn = 0; turn < tokens.length; turn++) {
    const waiting = await Promise.all(tokens.map(view));
    assert.ok(waiting.every(({ room }) => room.phase === 'countdown' && !room.view?.actions?.length));
    assert.equal(waiting[0].room.deadline, Date.now() + 3000);
    await assert.rejects(play(tokens[0], 'countdown', 'answer', 'Adiantada'), { status: 409 });
    context.mock.timers.tick(3000);
    const answering = await Promise.all(tokens.map(view));
    const active = answering.findIndex(({ room }) => room.view?.actions?.[0]?.id === 'answer');
    assert.ok(active >= 0 && !turns.has(active));
    turns.add(active);
    const other = (active + 1) % tokens.length;
    assert.equal(answering[other].room.view?.secret, undefined);
    await assert.rejects(play(tokens[other], 'answer', 'answer', 'Fora da vez'), { status: 409 });
    await assert.rejects(play(tokens[active], 'answer', 'answer', '  '), { status: 422 });
    if (turn === 1) {
      context.mock.timers.tick(45000);
      await assert.rejects(play(tokens[active], 'answer', 'answer', 'Atrasada'), { status: 409 });
    } else {
      await play(tokens[active], 'answer', 'answer', `  Uma frase da vez ${turn + 1}  `);
    }
  }

  const discussion = await view(tokens[0]);
  assert.equal(discussion.room.phase, 'discussion');
  assert.equal(discussion.room.deadline, Date.now() + 60000);
  assert.ok(discussion.room.view?.entries?.length);
  assert.deepEqual(discussion.room.view?.messages, []);
  await assert.rejects(play(tokens[0], 'discussion', 'chat', '  '), { status: 422 });
  await assert.rejects(play(tokens[0], 'discussion', 'chat', 'x'.repeat(241)), { status: 422 });
  await assert.rejects(play(tokens[0], 'discussion', 'vote', 'suspeito'), { status: 409 });
  await Promise.all(tokens.map((token, index) => play(token, 'discussion', 'chat', ' Suspeito ' + index)));
  const chat = await view(tokens[1]);
  assert.equal(chat.room.deadline, discussion.room.deadline);
  assert.equal(chat.room.view?.secret, undefined);
  assert.deepEqual(chat.room.view?.messages?.map(item => [item.name, item.text]).sort(),
    [['Ana', 'Suspeito 0'], ['Bia', 'Suspeito 1'], ['Cris', 'Suspeito 2']]);
  context.mock.timers.tick(60000);
  await assert.rejects(play(tokens[0], 'discussion', 'chat', 'Mensagem atrasada'), { status: 409 });
  const ballot = await view(tokens[0]);
  assert.equal(ballot.room.phase, 'vote');
  assert.equal(ballot.room.view?.messages, undefined);
  assert.deepEqual(ballot.room.view?.entries?.map(entry => entry.value), ['Uma frase da vez 1', 'Sem resposta', 'Uma frase da vez 3']);
  const ballots = await Promise.all(tokens.map(view));
  await Promise.all(ballots.map(({ room }, index) => play(tokens[index], 'vote', 'vote', room.view?.actions?.[0].options?.[0].value)));
  const result = await view(host.token);
  assert.equal(result.room.phase, 'result');
  assert.ok(result.room.view?.entries?.some(entry => entry.value.startsWith('Impostor ·')));
  const next = await play(host.token, 'result', 'next');
  assert.equal(next.room.round, 2);
  assert.equal(next.room.phase, 'reveal');
  assert.equal(next.room.view?.entries, undefined);
});
