import type { GamePlayer, GameView } from '../games/core';

export const onlineGames = {
  sync: { title: 'Sintonia', minPlayers: 2 },
  'most-likely': { title: 'Quem é mais provável?', minPlayers: 3 },
} as const;

export type OnlineGameId = keyof typeof onlineGames;

export type RoomSession = { code: string; token: string };
export type OnlineRoom = {
  code: string;
  players: GamePlayer[];
  gameId: OnlineGameId;
  rounds: number;
  host: boolean;
  started: boolean;
  finished: boolean;
  round: number;
  deadline: number | null;
  revision: number;
  phase: string | null;
  view: GameView | null;
};
export type OnlineResponse = { room: OnlineRoom; token?: string };
