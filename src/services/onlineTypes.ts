import type { GamePlayer, GameView } from '../games/core';

export type RoomSession = { code: string; token: string };
export type OnlineRoom = {
  code: string;
  players: GamePlayer[];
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
