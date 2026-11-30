import type { GameAction, GameId, GamePlayer, GameState, GameView } from '../../games/core';

export interface Profile extends GamePlayer {}
export interface Member extends GamePlayer {
  ready: boolean;
  connected: boolean;
}

export type MatchMode = 'classico' | 'maratona' | 'aleatorio' | 'personalizado';

export interface RoomSettings {
  mode: MatchMode;
  rounds: number;
  seconds: number;
  category: string;
  sequence: GameId[];
  gameSettings: Record<string, string | number | boolean>;
  customContent: string[];
}

export interface Room {
  code: string;
  name: string;
  hostId: string;
  players: Member[];
  gameId: GameId;
  settings: RoomSettings;
}

export interface Match {
  id: string;
  gameId: GameId;
  state: GameState;
  lineup: GameId[];
  index: number;
  totals: Record<string, number>;
  deadline: number | null;
  startedAt: number;
  onePhone?: boolean;
  handoffAt?: number;
  revision: number;
  historySaved?: boolean;
  story?: string;
}

export interface MatchRecord {
  id: string;
  gameIds: GameId[];
  players: GamePlayer[];
  scores: Record<string, number>;
  endedAt: number;
  story?: string;
}

export interface AuthService {
  createProfile(name: string, avatar: number): Profile;
}

export interface RoomService {
  create(profile: Profile, name: string, gameId: GameId): Room;
  addPlayer(room: Room, player: Member): Room;
  removePlayer(room: Room, playerId: string): Room;
  setHost(room: Room, actorId: string, hostId: string): Room;
}

export interface PresenceService {
  setConnected(room: Room, id: string, connected: boolean): Room;
  setReady(room: Room, id: string, ready: boolean): Room;
}

export interface ReconnectService {
  reconnect(room: Room, id: string): Room;
}

export interface SynchronizationService {
  apply(match: Match, action: GameAction, expectedRevision?: number): Match;
  view(match: Match, playerId: string): GameView;
  serialize(match: Match): string;
}

export interface VotingService {
  canVote(playerId: string, eligibleIds: string[], submittedIds: string[]): boolean;
}

export interface ScoreService {
  summarize(totals: Record<string, number>, roundScores: Record<string, number>, normalized: boolean): Record<string, number>;
}

export interface HistoryService {
  add(history: MatchRecord[], record: MatchRecord): MatchRecord[];
}

export interface ContentService {
  validEntries(value: string): string[];
}
