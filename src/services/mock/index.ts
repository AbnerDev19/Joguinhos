import { shuffle, type GameId } from '../../games/core';
import type { AuthService, ContentService, HistoryService, Member, PresenceService, ReconnectService, Room, RoomService, ScoreService, VotingService } from '../contracts';

const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export const authService: AuthService = {
  createProfile(name, avatar) {
    return { id: 'local', name: name.trim().slice(0, 24) || 'Jogador 1', avatar };
  },
};

function electHost(room: Room, players: Member[]): Room {
  const hostId = players.find(player => player.id === room.hostId && player.connected)?.id
    ?? players.find(player => player.connected)?.id
    ?? players[0]?.id
    ?? room.hostId;
  return { ...room, hostId, players };
}

export const roomService: RoomService = {
  create(profile, name, gameId) {
    const code = shuffle([...alphabet], Date.now() + Math.floor(Math.random() * 10_000)).slice(0, 6).join('');
    return {
      code, name: name.trim().slice(0, 32) || 'Sala da galera', hostId: profile.id, gameId,
      players: [{ ...profile, ready: true, connected: true }],
      settings: { mode: 'classico', rounds: 3, seconds: 45, category: '', sequence: [gameId], gameSettings: {}, customContent: [] },
    };
  },
  addPlayer(room, player) {
    if (room.players.length >= 10 || room.players.some(existing => existing.id === player.id)) return room;
    return { ...room, players: [...room.players, player] };
  },
  removePlayer(room, playerId) {
    if (room.hostId === playerId) return room;
    return electHost(room, room.players.filter(player => player.id !== playerId));
  },
  setHost(room, actorId, hostId) {
    if (room.hostId !== actorId || !room.players.some(player => player.id === hostId && player.connected)) return room;
    return { ...room, hostId };
  },
};

export const presenceService: PresenceService = {
  setConnected(room, id, connected) {
    return electHost(room, room.players.map(player => player.id === id ? { ...player, connected } : player));
  },
  setReady(room, id, ready) {
    return { ...room, players: room.players.map(player => player.id === id ? { ...player, ready } : player) };
  },
};

export const reconnectService: ReconnectService = {
  reconnect: (room, id) => presenceService.setConnected(room, id, true),
};

export const votingService: VotingService = {
  canVote: (playerId, eligibleIds, submittedIds) => eligibleIds.includes(playerId) && !submittedIds.includes(playerId),
};

export const scoreService: ScoreService = {
  summarize(totals, roundScores, normalized) {
    const maximum = Math.max(0, ...Object.values(roundScores));
    return Object.fromEntries(Object.entries(totals).map(([id, score]) => {
      const roundScore = roundScores[id] ?? 0;
      const points = normalized ? (maximum ? Math.round(100 * roundScore / maximum) : 0) : roundScore;
      return [id, score + points];
    }));
  },
};

export const historyService: HistoryService = {
  add: (history, record) => history.some(match => match.id === record.id) ? history : [record, ...history].slice(0, 100),
};

export const contentService: ContentService = {
  validEntries: value => [...new Set(value.split(/\r?\n/).map(line => line.trim().slice(0, 160)).filter(Boolean))].slice(0, 100),
};

export function chooseLineup(room: Room, eligible: GameId[], seed: number): GameId[] {
  switch (room.settings.mode) {
    case 'maratona': return shuffle(eligible, seed).slice(0, 4);
    case 'aleatorio': return shuffle(eligible, seed).slice(0, 1);
    case 'personalizado': return room.settings.sequence.filter(id => eligible.includes(id));
    default: return eligible.includes(room.gameId) ? [room.gameId] : [];
  }
}
