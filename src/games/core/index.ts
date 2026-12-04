export type GameId =
  | 'impostor'
  | 'most-likely'
  | 'drawing-telephone'
  | 'sleeping-city'
  | 'convincing-lie'
  | 'stop'
  | 'who-am-i'
  | 'survival-island'
  | 'music-quiz'
  | 'chaotic-story'
  | 'sync';

export interface GamePlayer {
  id: string;
  name: string;
  avatar: number;
}

export interface GameState {
  phase: string;
  round: number;
  players: GamePlayer[];
  scores: Record<string, number>;
  complete: boolean;
}

export interface GameContext {
  players: GamePlayer[];
  rounds: number;
  seconds: number;
  category: string;
  seed: number;
  settings: Record<string, string | number | boolean>;
  customContent: string[];
}

export interface Drawing {
  strokes: {
    color: string;
    width: number;
    points: { x: number; y: number }[];
  }[];
}

export interface GameAction {
  playerId: string;
  id: string;
  value?: string | Record<string, string> | Drawing;
  now: number;
}

export interface ViewAction {
  id: string;
  label: string;
  kind: 'button' | 'text' | 'choice' | 'fields' | 'drawing';
  placeholder?: string;
  maxLength?: number;
  options?: { label: string; value: string }[];
  fields?: { id: string; label: string; placeholder?: string }[];
  secondary?: { id: string; label: string };
}

export interface GameView {
  title: string;
  description?: string;
  secret?: string;
  notes?: string[];
  messages?: { id: number; name: string; text: string }[];
  entries?: { label: string; value: string; playerId?: string; drawing?: Drawing }[];
  actions?: ViewAction[];
  drawing?: Drawing;
  audioKey?: string;
  shareText?: string;
  timeLimit?: number;
  result?: boolean;
}

export interface GameSetting {
  id: string;
  label: string;
  type: 'toggle' | 'number' | 'choice';
  defaultValue: string | number | boolean;
  min?: number;
  max?: number;
  options?: { label: string; value: string }[];
}

export interface GameModule<S extends GameState> {
  id: GameId;
  title: string;
  description: string;
  minPlayers: number;
  category: string;
  duration: string;
  color: string;
  rules: string[];
  categories?: string[];
  settings?: GameSetting[];
  cooperative?: boolean;
  initial(ctx: GameContext): S;
  view(state: S, playerId: string): GameView;
  act(state: S, action: GameAction): S;
}

export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const result = [...items];
  let value = seed >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    const j = value % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ');
}

export function createScores(players: GamePlayer[]): Record<string, number> {
  return Object.fromEntries(players.map(({ id }) => [id, 0]));
}

export function addScores(scores: Record<string, number>, awards: Record<string, number>): Record<string, number> {
  const next = { ...scores };
  for (const [id, points] of Object.entries(awards)) next[id] = (next[id] ?? 0) + points;
  return next;
}
