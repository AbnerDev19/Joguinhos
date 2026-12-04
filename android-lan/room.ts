import { maxImpostors } from '../src/games/impostor';
import { initialSharedImpostor, onlineImpostor, type OnlineImpostorState } from '../src/games/impostor/online';
import { drawInviteQr } from './qr';
import { impostorCategories } from '../src/games/impostor/words';

type Player = { id: string; name: string; avatar: number; token: string };
type Request = {
  action?: string; name?: string; token?: string; theme?: string; count?: number; rounds?: number;
  revision?: number; turn?: number; phase?: string; value?: string;
};
type Reply = { status: number; body: object };

export function createRoom() {
  const players: Player[] = [];
  let state: OnlineImpostorState | undefined;
  let deadline: number | null = null;
  let revision = 0;
  let turn = 0;
  const error = (status: number, message: string): Reply => ({ status, body: { error: message } });

  function playerToken() {
    return Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function snapshot(player?: Player, token?: string): Reply {
    return { status: 200, body: {
      token, serverTime: Date.now(), phase: state?.phase ?? 'lobby', revision, turn, deadline,
      host: player === players[0] && !!player, me: player?.id, name: player?.name,
      players: players.map(({ id, name }) => ({ id, name })),
      themes: impostorCategories, maxImpostors: maxImpostors(players.length),
      round: state?.round, theme: state?.theme, finished: state?.complete,
      view: state && player ? onlineImpostor.view(state, player.id) : undefined,
    } };
  }

  function update(next: OnlineImpostorState, now: number) {
    if (next === state) return;
    if (next.phase !== state?.phase || next.round !== state?.round) {
      const limit = onlineImpostor.view(next, players[0].id).timeLimit;
      deadline = limit ? now + limit * 1000 : null;
    }
    state = next;
    revision++;
  }

  return function request(input: Request, localHost: boolean): Reply {
    if (!input || typeof input !== 'object') return error(400, 'Pedido inválido.');
    let player = localHost ? players[0] : players.find(member => member.token === input.token);
    const now = Date.now();
    const expired = state && deadline !== null && deadline <= now;
    if (expired && state) update(onlineImpostor.act(state, { id: 'timeout', playerId: players[0].id, now }), now);

    if (input.action === 'view') return snapshot(player);

    if (input.action === 'open' || input.action === 'join') {
      if (input.action === 'open' && !localHost) return error(403, 'Abra a sala no Android anfitrião.');
      if (player) return snapshot(player);
      if (input.action === 'join' && !players.length) return error(409, 'O anfitrião ainda vai abrir a sala.');
      if (state || players.length >= 10) return error(409, 'Sala cheia ou partida em andamento.');
      const name = typeof input.name === 'string' ? input.name.trim().slice(0, 24) : '';
      if (!name) return error(400, 'Digite seu nome.');
      if (players.some(member => member.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR')))
        return error(409, 'Esse nome já está na sala.');
      player = { id: playerToken(), name, avatar: players.length, token: playerToken() };
      players.push(player);
      revision++;
      return snapshot(player, localHost ? undefined : player.token);
    }

    if (!player) return error(403, 'Entre na sala para jogar.');
    const host = localHost && player === players[0];
    if (input.action === 'leave' && !host && !state) {
      players.splice(players.indexOf(player), 1);
      revision++;
      return snapshot();
    }

    if (input.action === 'start' || input.action === 'next') {
      if (!host) return error(403, 'Só o anfitrião pode fazer isso.');
      if (input.revision !== revision) return error(409, 'A sala mudou. Confira e tente de novo.');
      const theme = input.theme ?? '';
      if (theme !== '' && !impostorCategories.includes(theme)) return error(400, 'Escolha um tema da lista.');
      if ((input.action === 'start' && state) || (input.action === 'next' && state?.phase !== 'result'))
        return error(409, 'Aguarde a rodada terminar.');
      if (players.length < 3) return error(409, 'A sala precisa de pelo menos três jogadores.');
      if (!state || state.complete) {
        update(initialSharedImpostor({
          players: players.map(({ id, name, avatar }) => ({ id, name, avatar })),
          rounds: state?.totalRounds ?? ([1, 3, 5].includes(input.rounds ?? 0) ? Number(input.rounds) : 3),
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
          category: theme, seconds: 45, customContent: [],
          settings: { impostors: state?.count ?? input.count ?? 1, previousCard: state?.word ?? '' },
        }, state?.impostors), now);
      } else {
        update(onlineImpostor.act(state, { id: 'next', playerId: player.id, value: theme, now }), now);
      }
      turn++;
      return snapshot(player);
    }

    if (expired) return error(409, 'O tempo desta jogada acabou.');
    if (!state || input.turn !== turn || input.phase !== state.phase) return error(409, 'A sala mudou. Confira e tente de novo.');
    const id = input.action ?? '';
    const allowed = onlineImpostor.view(state, player.id).actions?.some(action => action.id === id);
    if (!allowed) return error(409, 'Esta jogada não está disponível.');
    const next = onlineImpostor.act(state, { id, playerId: player.id, value: input.value, now });
    if (next === state) return error(422, 'Confira o que digitou e tente de novo.');
    update(next, now);
    return snapshot(player);
  };
}

const room = createRoom();
Object.assign(globalThis, {
  caosRoom: room,
  caosInviteQr: drawInviteQr,
  caosGuestRequest(id: string, body: string) {
    const bridge = (globalThis as typeof globalThis & { CaosHost: { reply(id: string, status: number, body: string): void } }).CaosHost;
    try {
      const response = room(JSON.parse(body), false);
      bridge.reply(id, response.status, JSON.stringify(response.body));
    } catch {
      bridge.reply(id, 400, JSON.stringify({ error: 'Pedido inválido.' }));
    }
  },
});
