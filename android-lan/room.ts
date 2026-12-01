import { game, initialImpostor, impostorPrivateCard, impostorPrivateClue, isImpostorHandoff, maxImpostors, seenImpostorPlayers, type ImpostorState } from '../src/games/impostor';
import { answerFormat, impostorCategories } from '../src/games/impostor/words';

type Player = { id: string; name: string; avatar: number; token: string };
type Request = { action?: string; name?: string; token?: string; theme?: string; count?: number; rounds?: number; revision?: number; turn?: number };
type Reply = { status: number; body: object };

export function createRoom() {
  const players: Player[] = [];
  let state: ImpostorState | undefined;
  let revision = 0;
  let turn = 0;
  const error = (status: number, message: string): Reply => ({ status, body: { error: message } });

  function playerToken() {
    return Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  function snapshot(player?: Player, token?: string): Reply {
    const host = !!player && player === players[0];
    const match = state;
    const view = match && player && game.view(match, player.id);
    const phase = match ? (isImpostorHandoff(match) ? 'cards' : match.phase) : 'lobby';
    const seen = match ? seenImpostorPlayers(match) : [];
    return { status: 200, body: {
      token, phase, revision, turn, host, me: player?.id, name: player?.name,
      players: players.map(({ id, name }) => ({ id, name, seen: seen.includes(id) })),
      themes: impostorCategories, maxImpostors: maxImpostors(players.length),
      round: match?.round, theme: match?.theme, count: match?.count, rounds: match?.totalRounds,
      ownCard: match && player ? impostorPrivateCard(match, player.id) : undefined,
      clue: match && player ? impostorPrivateClue(match, player.id) : undefined,
      format: match && answerFormat(match.word),
      discussion: phase === 'discussion' && view ? { text: view.description, order: view.entries?.map(entry => entry.value) } : undefined,
      result: phase === 'result' && view ? { text: view.description, roles: view.entries } : undefined,
    } };
  }

  return function request(input: Request, localHost: boolean): Reply {
    if (!input || typeof input !== 'object') return error(400, 'Pedido inválido.');
    let player = localHost ? players[0] : players.find(member => member.token === input.token);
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
    if (['start', 'next', 'reveal-roles'].includes(input.action ?? '') && !host)
      return error(403, 'Só o anfitrião pode fazer isso.');
    if (input.action === 'start' || input.action === 'next') {
      if (input.revision !== revision) return error(409, 'A sala mudou. Confira e tente de novo.');
      const theme = input.theme ?? '';
      if (theme !== '' && !impostorCategories.includes(theme)) return error(400, 'Escolha um tema da lista.');
      if ((input.action === 'start' && state) || (input.action === 'next' && state?.phase !== 'result'))
        return error(409, 'Aguarde a rodada terminar.');
      if (players.length < 3) return error(409, 'A sala precisa de pelo menos três jogadores.');
      if (!state || state.complete) {
        state = initialImpostor({
          // The server's private tokens are never stored in the game state.
          players: players.map(({ id, name, avatar }) => ({ id, name, avatar })),
          rounds: state?.totalRounds ?? ([1, 3, 5].includes(input.rounds ?? 0) ? Number(input.rounds) : 3),
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
          category: theme, seconds: 60, customContent: [],
          settings: { impostors: state?.count ?? input.count ?? 1, previousCard: state?.word ?? '' },
        }, state?.impostors);
      } else {
        state = game.act(state, { id: 'next', playerId: player.id, value: theme, now: Date.now() });
      }
      turn++;
      revision++;
      return snapshot(player);
    }

    if (!state || !['seen', 'reveal-roles'].includes(input.action ?? '')) return error(400, 'Ação indisponível.');
    if (input.turn !== turn) return error(409, 'A rodada mudou. Confira e tente de novo.');
    const next = game.act(state, { id: input.action!, playerId: player.id, now: Date.now() });
    if (next !== state) {
      state = next;
      revision++;
    }
    return snapshot(player);
  };
}

const room = createRoom();
Object.assign(globalThis, {
  caosRoom: room,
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
