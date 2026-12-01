import type { GameId, GameModule, GameState } from '../core';
import { game as impostor } from '../impostor';
import { game as mostLikely } from '../most-likely';
import { game as drawingTelephone } from '../drawing-telephone';
import { game as sleepingCity } from '../sleeping-city';
import { game as convincingLie } from '../convincing-lie';
import { game as stop } from '../stop';
import { game as whoAmI } from '../who-am-i';
import { game as survivalIsland } from '../survival-island';
import { game as musicQuiz } from '../music-quiz';
import { game as chaoticStory } from '../chaotic-story';
import { game as sync } from '../sync';

export const games: readonly GameModule<GameState>[] = [
  impostor, mostLikely, drawingTelephone, sleepingCity, convincingLie, stop, whoAmI,
  survivalIsland, musicQuiz, chaoticStory, sync,
];

export const gameRegistry = Object.fromEntries(games.map(game => [game.id, game])) as Record<GameId, GameModule<GameState>>;

export function isGameId(id: string | undefined): id is GameId {
  return !!id && Object.hasOwn(gameRegistry, id);
}
