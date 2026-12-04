import type { GameModule, GameState } from '../games/core';
import { onlineImpostor } from '../games/impostor/online';
import { game as sync } from '../games/sync';
import { game as mostLikely } from '../games/most-likely';
import { onlineGames, type OnlineGameId, type OnlineResponse, type OnlineRoom } from './onlineTypes';

const allGames: Record<OnlineGameId, GameModule<GameState>> = { impostor: onlineImpostor, sync, 'most-likely': mostLikely };

function selectedGame(value: unknown): OnlineGameId {
  if (value === undefined || value === 'sync') return 'sync';
  if (value === 'most-likely' || value === 'impostor') return value;
  throw new RoomError('Escolha um jogo online disponível.', 400);
}

type Match = GameState;
type Member = { id: string; name: string; avatar: number; credential: string };
export type StoredRoom = {
  code: string;
  revision: number;
  expires_at: string;
  state: { players: Member[]; match: Match | null; deadline: number | null; gameId?: OnlineGameId; rounds?: number };
};
export type OnlineStore = {
  load(code: string): Promise<StoredRoom | undefined>;
  create(room: StoredRoom): Promise<boolean>;
  replace(room: StoredRoom, oldRevision: number): Promise<boolean>;
};

export class RoomError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

const roomCode = /^[A-Z0-9]{6}$/;
const roomToken = /^[0-9a-f]{64}$/;
const codeCharacters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function hex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function hash(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return hex(new Uint8Array(digest));
}

function displayName(value: unknown) {
  if (typeof value !== 'string') throw new RoomError('Digite seu nome.', 400);
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 24) throw new RoomError('Use um nome de até 24 caracteres.', 400);
  return name;
}

async function member(name: string, avatar: number) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  return { token, player: { id: crypto.randomUUID(), name, avatar, credential: await hash(token) } };
}

function projection(room: StoredRoom, viewer: Member): OnlineRoom {
  const { players, match, deadline, gameId = 'sync', rounds = 3 } = room.state;
  return {
    code: room.code, gameId, rounds, players: players.map(({ id, name, avatar }) => ({ id, name, avatar })),
    host: viewer.id === players[0].id, started: Boolean(match), finished: match?.complete ?? false,
    round: match?.round ?? 0, phase: match?.phase ?? null, deadline, serverTime: Date.now(), revision: room.revision,
    view: match ? allGames[gameId].view(match, viewer.id) : null,
  };
}

function move(room: StoredRoom, match: Match, now: number) {
  const game = allGames[room.state.gameId ?? 'sync'];
  const changed = room.state.match?.phase !== match.phase || room.state.match?.round !== match.round;
  const limit = match.players.map(({ id }) => game.view(match, id).timeLimit ?? 0).find(Boolean);
  const deadline = match.complete || !limit ? null : changed ? now + limit * 1000 : room.state.deadline;
  return { ...room.state, match, deadline };
}

export async function onlineCommand(store: OnlineStore, input: Record<string, unknown>): Promise<OnlineResponse> {
  const { action, value, token } = input;
  const now = Date.now();
  if (action === 'create') {
    const gameId = selectedGame(input.gameId);
    const rounds = input.rounds ?? 3;
    if (rounds !== 3 && rounds !== 5 && rounds !== 8) throw new RoomError('Escolha 3, 5 ou 8 rodadas.', 400);
    const { token, player } = await member(displayName(input.name), 0);
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => codeCharacters[byte & 31]).join('');
      const room: StoredRoom = {
        code, expires_at: new Date(now + 6 * 60 * 60 * 1000).toISOString(), revision: 0,
        state: { players: [player], match: null, deadline: null, gameId, rounds },
      };
      if (await store.create(room)) return { room: projection(room, player), token };
    }
    throw new RoomError('Não foi possível criar a sala agora.', 503);
  }
  const code = typeof input.code === 'string' ? input.code.trim().toUpperCase() : '';
  if (!roomCode.test(code)) throw new RoomError('Digite o código de seis caracteres.', 400);
  const entering = action === 'join' ? await member(displayName(input.name), 1) : undefined;
  const credential = typeof token === 'string' && roomToken.test(token) ? await hash(token) : null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const room = await store.load(code);
    if (!room || Date.parse(room.expires_at) <= now) throw new RoomError('Sala não encontrada ou expirada.', 404);
    const { state } = room;
    const viewer = state.players.find(player => player.credential === credential);
    if (entering) {
      if (viewer) return { room: projection(room, viewer) };
      if (state.match) throw new RoomError('Esta partida já começou.', 409);
      if (state.players.length >= 10) throw new RoomError('Esta sala está cheia.', 409);
      const next = { ...room, revision: room.revision + 1, state: { ...state, players: [...state.players, entering.player] } };
      if (await store.replace(next, room.revision)) return { room: projection(next, entering.player), token: entering.token };
      continue;
    }
    if (!viewer) throw new RoomError('Abra a sala com a sessão deste aparelho.', 403);
    const gameId = state.gameId ?? 'sync';
    const game = allGames[gameId];
    const host = viewer.id === state.players[0].id;
    const match = state.match;
    let nextState = state;
    const expired = match && state.deadline !== null && state.deadline <= now;
    if (expired) {
      const timed = game.act(match, { id: 'timeout', playerId: state.players[0].id, now });
      nextState = move(room, timed, now);
    } else if (action === 'start' && host && !match && state.players.length >= onlineGames[gameId].minPlayers) {
      const players = state.players.map(({ id, name, avatar }) => ({ id, name, avatar }));
      const started = game.initial({
        players, rounds: state.rounds ?? 3, seconds: 45, category: '', seed: crypto.getRandomValues(new Uint32Array(1))[0],
        settings: {}, customContent: [],
      });
      nextState = move(room, started, now);
    } else if (action === 'play' && match && typeof input.move === 'string' && input.round === match.round && input.phase === match.phase) {
      const id = input.move;
      const allowed = game.view(match, viewer.id).actions?.some(item => item.id === id);
      if (!allowed || (id === 'next' && !host)) throw new RoomError('Esta jogada já passou ou não está disponível.', 409);
      const updated = game.act(match, { id, playerId: viewer.id, value: typeof value === 'string' ? value : undefined, now });
      if (updated === match) throw new RoomError('Confira a sua resposta e tente novamente.', 422);
      nextState = move(room, updated, now);
    } else if (action !== 'view') {
      throw new RoomError('A sala mudou. Confira a tela e tente novamente.', 409);
    }
    if (nextState === state) return { room: projection(room, viewer) };
    const next = { ...room, revision: room.revision + 1, state: nextState };
    if (await store.replace(next, room.revision)) {
      if (expired && action === 'play') throw new RoomError('O tempo desta jogada acabou.', 409);
      return { room: projection(next, viewer) };
    }
  }
  throw new RoomError('A sala está recebendo jogadas. Tente novamente.', 409);
}
