import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createScores, normalize, type GameAction, type GameContext, type GameId, type GamePlayer } from '../games/core';
import { initialImpostor, type ImpostorState } from '../games/impostor';
import { gameRegistry, games } from '../games/registry';
import type { Match, MatchRecord, Profile, Room, RoomSettings, SynchronizationService } from '../services/contracts';
import { authService, chooseLineup, historyService, presenceService, reconnectService, roomService, scoreService } from '../services/mock';

const sampleNames = ['Bia', 'Dani', 'Rafa', 'Léo', 'Malu', 'Nina', 'Caio', 'Iza', 'Gui', 'Luna'];
const defaultProfile = authService.createProfile('Jogador 1', 0);

interface Preferences { sound: boolean; haptics: boolean; reducedMotion: boolean; }
interface LocalData {
  profile: Profile;
  onboarded: boolean;
  preferences: Preferences;
  room: Room | null;
  match: Match | null;
  history: MatchRecord[];
  activeId: string;
  lastImpostorDraw?: string[];
}
type OnePhoneOptions = { impostors: number; previousCard?: string };

interface LocalStore extends LocalData {
  saveProfile(name: string, avatar: number): void;
  dismissOnboarding(): void;
  setPreference(key: keyof Preferences, value: boolean): void;
  createRoom(name: string, gameId: GameId): void;
  startOnePhone(gameId: GameId, names: string[], rounds: number, category: string, options?: OnePhoneOptions, now?: number): boolean;
  coverOnePhone(id?: string, now?: number): void;
  showOnePhone(now?: number): void;
  leaveRoom(): void;
  addLocalPlayer(): void;
  addSimulatedPlayers(): void;
  switchPlayer(id: string): void;
  toggleReady(id: string): void;
  setConnected(id: string, connected: boolean): void;
  removePlayer(id: string): void;
  changeHost(id: string): void;
  changeGame(id: GameId): void;
  updateSettings(settings: Partial<RoomSettings>): void;
  startMatch(now?: number): boolean;
  submit(action: Pick<GameAction, 'id' | 'value'>, now?: number): boolean;
  tick(now?: number): void;
  nextGame(now?: number): boolean;
  returnToLobby(): void;
  saveStory(story: string): boolean;
}

function gameSettings(gameId: GameId) {
  return Object.fromEntries(gameRegistry[gameId].settings?.map(setting => [setting.id, setting.defaultValue]) ?? []);
}

function phaseDeadline(match: Match, now: number): number | null {
  if (match.state.complete) return null;
  for (const { id } of match.state.players) {
    const seconds = gameRegistry[match.gameId].view(match.state, id).timeLimit;
    if (seconds && seconds > 0) return now + seconds * 1000;
  }
  return null;
}

export const localSync: SynchronizationService = {
  apply(match, action, expectedRevision) {
    if (match.state.complete || (expectedRevision !== undefined && match.revision !== expectedRevision)) return match;
    if (!match.state.players.some(player => player.id === action.playerId)) return match;
    if (action.id === 'timeout' && (match.deadline === null || action.now < match.deadline)) return match;
    const game = gameRegistry[match.gameId];
    if (action.id !== 'timeout' && !game.view(match.state, action.playerId).actions?.some(candidate => candidate.id === action.id || candidate.secondary?.id === action.id)) return match;
    const state = game.act(match.state, action);
    if (state === match.state) return match;
    const next = { ...match, state, revision: match.revision + 1 };
    if (state.phase !== match.state.phase || state.round !== match.state.round || state.complete) {
      next.deadline = phaseDeadline(next, action.now);
    }
    return next;
  },
  view: (match, playerId) => gameRegistry[match.gameId].view(match.state, playerId),
  serialize: match => JSON.stringify(match),
};

function impostorPlayerKeys(players: readonly GamePlayer[]) {
  const occurrences = new Map<string, number>();
  return players.map(player => {
    const name = normalize(player.name);
    const count = (occurrences.get(name) ?? 0) + 1;
    occurrences.set(name, count);
    return JSON.stringify([name, count]);
  });
}

function impostorDraw(match: Match | null): string[] | undefined {
  if (!match?.onePhone || match.gameId !== 'impostor') return undefined;
  const { players, impostors } = match.state as ImpostorState;
  return impostorPlayerKeys(players).filter((_, index) => impostors.includes(players[index].id));
}

function newStage(room: Room, players: Profile[], lineup: GameId[], index: number, gameId: GameId, now: number, previous?: Match, lastDraw: string[] = []): Match {
  const title = gameRegistry[gameId];
  const id = previous?.id ?? `${room.code}-${now}`;
  const settings = gameId === room.gameId ? room.settings.gameSettings : gameSettings(gameId);
  const context: GameContext = {
    players, rounds: room.settings.rounds, seconds: room.settings.seconds,
    category: gameId === room.gameId ? room.settings.category : '',
    seed: (now ^ (index * 0x9e3779b9)) >>> 0, settings,
    customContent: gameId === room.gameId ? room.settings.customContent : [],
  };
  const previousImpostors = impostorPlayerKeys(players).flatMap((key, position) => lastDraw.includes(key) ? [players[position].id] : []);
  const state = gameId === 'impostor' ? initialImpostor(context, previousImpostors) : title.initial(context);
  const match: Match = {
    id, gameId, state, lineup, index, totals: previous ? currentScores(previous) : createScores(players),
    deadline: null, startedAt: now + 3000, revision: (previous?.revision ?? 0) + 1, story: previous?.story,
  };
  return { ...match, deadline: phaseDeadline(match, match.startedAt) };
}

export function currentScores(match: Match) {
  return scoreService.summarize(match.totals, gameRegistry[match.gameId].cooperative ? {} : match.state.scores, match.lineup.length > 1);
}

function recordFinished(match: Match, history: MatchRecord[], now: number) {
  if (!match.state.complete || match.index < match.lineup.length - 1 || match.historySaved) return { match, history };
  return {
    match: { ...match, historySaved: true },
    history: historyService.add(history, {
      id: match.id, gameIds: match.lineup, players: match.state.players,
      scores: currentScores(match), endedAt: now, story: match.story,
    }),
  };
}

function withHost(store: LocalStore, change: (room: Room) => Room) {
  const { room, activeId } = store;
  return room && room.hostId === activeId ? { room: change(room) } : store;
}

function addPlayer(room: Room, ready: boolean) {
  const used = new Set(room.players.map(player => player.id));
  const index = sampleNames.findIndex((_, position) => !used.has(`sim-${position}`));
  if (index < 0) return room;
  return roomService.addPlayer(room, {
    id: `sim-${index}`, name: sampleNames[index], avatar: index + 1, ready, connected: true,
  });
}

export const useLocal = create<LocalStore>()(persist((set, get) => ({
  profile: defaultProfile,
  onboarded: false,
  preferences: { sound: true, haptics: true, reducedMotion: false },
  room: null,
  match: null,
  history: [],
  activeId: defaultProfile.id,
  saveProfile: (name, avatar) => set(store => {
    const profile = authService.createProfile(name, avatar);
    const room = store.room && { ...store.room, players: store.room.players.map(player => player.id === profile.id ? { ...player, ...profile } : player) };
    return { profile, room };
  }),
  dismissOnboarding: () => set({ onboarded: true }),
  setPreference: (key, value) => set(store => ({ preferences: { ...store.preferences, [key]: value } })),
  createRoom: (name, gameId) => set(store => {
    const room = roomService.create(store.profile, name, gameId);
    return { room: { ...room, settings: { ...room.settings, gameSettings: gameSettings(gameId) } }, activeId: store.profile.id, match: null };
  }),
  startOnePhone: (gameId, names, rounds, category, options, now = Date.now()) => {
    const game = gameRegistry[gameId];
    const cleaned = names.map(name => name.trim().slice(0, 24));
    if (cleaned.some(name => !name) || cleaned.length < game.minPlayers || cleaned.length > 10 || ![1, 3, 5].includes(rounds)) return false;
    const { profile, match: previousMatch, lastImpostorDraw } = get();
    const host = { ...profile, name: cleaned[0] };
    let room = roomService.create(host, 'Um celular', gameId);
    for (const [index, name] of cleaned.slice(1).entries()) {
      room = roomService.addPlayer(room, { id: `shared-${index}`, name, avatar: index + 1, ready: true, connected: true });
    }
    const settings = gameSettings(gameId);
    if (gameId === 'impostor' && options) {
      settings.impostors = options.impostors;
      if (options.previousCard !== undefined) settings.previousCard = options.previousCard;
    }
    room = {
      ...room,
      settings: { ...room.settings, rounds, seconds: 90, category, gameSettings: settings },
    };
    const previousDraw = impostorDraw(previousMatch) ?? lastImpostorDraw;
    const stage = newStage(room, room.players, [gameId], 0, gameId, now, undefined, previousDraw);
    const match = { ...stage, onePhone: true, handoffAt: now, startedAt: now, deadline: phaseDeadline(stage, now) };
    set({ room, activeId: host.id, match, lastImpostorDraw: impostorDraw(match) ?? lastImpostorDraw });
    return true;
  },
  coverOnePhone: (id, now = Date.now()) => set(store => {
    const { match } = store;
    if (!match?.onePhone || (id && !match.state.players.some(player => player.id === id))) return store;
    return { activeId: id ?? store.activeId, match: { ...match, handoffAt: match.handoffAt ?? now } };
  }),
  showOnePhone: (now = Date.now()) => set(store => {
    const { match } = store;
    if (!match?.onePhone || match.handoffAt === undefined) return store;
    const elapsed = Math.max(0, now - match.handoffAt);
    const deadline = match.deadline === null ? null : match.deadline + elapsed;
    return { match: { ...match, deadline, handoffAt: undefined } };
  }),
  leaveRoom: () => set(store => ({ room: null, match: null, activeId: store.profile.id })),
  addLocalPlayer: () => set(store => withHost(store, room => addPlayer(room, false))),
  addSimulatedPlayers: () => set(store => withHost(store, room => {
    let next = room;
    const { mode, sequence } = room.settings;
    const minimum = mode === 'personalizado' ? Math.max(2, ...sequence.map(id => gameRegistry[id].minPlayers)) : gameRegistry[room.gameId].minPlayers;
    const target = Math.min(10, Math.max(3, minimum));
    while (next.players.filter(player => player.connected).length < target) {
      const added = addPlayer(next, true);
      if (added === next) break;
      next = added;
    }
    return { ...next, players: next.players.map(player => ({ ...player, ready: player.connected })) };
  })),
  switchPlayer: id => set(store => store.room?.players.some(player => player.id === id) ? { activeId: id } : store),
  toggleReady: id => set(store => {
    const room = store.room;
    const player = room?.players.find(member => member.id === id);
    return room && player?.connected && (id === store.activeId || room.hostId === store.activeId)
      ? { room: presenceService.setReady(room, id, !player.ready) } : store;
  }),
  setConnected: (id, connected) => set(store => store.room && id === store.activeId ? {
    room: connected ? reconnectService.reconnect(store.room, id) : presenceService.setConnected(store.room, id, false),
  } : store),
  removePlayer: id => set(store => store.match ? store : withHost(store, room => roomService.removePlayer(room, id))),
  changeHost: id => set(store => withHost(store, room => roomService.setHost(room, store.activeId, id))),
  changeGame: id => set(store => store.match ? store : withHost(store, room => ({
    ...room, gameId: id, settings: { ...room.settings, category: '', gameSettings: gameSettings(id), customContent: [] },
  }))),
  updateSettings: changes => set(store => store.match ? store : withHost(store, room => ({ ...room, settings: { ...room.settings, ...changes } }))),
  startMatch: (now = Date.now()) => {
    const { room, match, activeId } = get();
    if (!room || match || room.hostId !== activeId) return false;
    const connected = room.players.filter(player => player.connected);
    if (connected.some(player => !player.ready)) return false;
    const players = [...connected].sort((a, b) => Number(b.id === room.hostId) - Number(a.id === room.hostId));
    const eligible = games.filter(game => players.length >= game.minPlayers).map(game => game.id);
    const lineup = chooseLineup(room, eligible, now);
    if (!lineup.length || (room.settings.mode === 'personalizado' && lineup.length !== room.settings.sequence.length)) return false;
    set({ match: newStage(room, players, lineup, 0, lineup[0], now) });
    return true;
  },
  submit: (action, now = Date.now()) => {
    const { room, match, activeId, history, lastImpostorDraw } = get();
    if (action.id === 'timeout' || !room || !match || match.handoffAt !== undefined || !room.players.some(player => player.id === activeId && player.connected) || now < match.startedAt) return false;
    if (match.deadline !== null && now >= match.deadline) {
      get().tick(now);
      return false;
    }
    const next = localSync.apply(match, { ...action, playerId: activeId, now }, match.revision);
    if (next === match) return false;
    const draw = next.state.round !== match.state.round ? impostorDraw(next) : undefined;
    set({ ...recordFinished(next, history, now), lastImpostorDraw: draw ?? lastImpostorDraw });
    return true;
  },
  tick: (now = Date.now()) => {
    const { match, history } = get();
    if (!match || match.handoffAt !== undefined || match.deadline === null || now < match.deadline) return;
    const next = localSync.apply(match, { id: 'timeout', playerId: match.state.players[0].id, now }, match.revision);
    set(recordFinished(next === match ? { ...match, deadline: null } : next, history, now));
  },
  nextGame: (now = Date.now()) => {
    const { room, match } = get();
    if (!room || !match?.state.complete || match.index + 1 >= match.lineup.length) return false;
    const index = match.index + 1;
    set({ match: newStage(room, match.state.players, match.lineup, index, match.lineup[index], now, match) });
    return true;
  },
  returnToLobby: () => set(({ match, lastImpostorDraw }) => ({ match: null, lastImpostorDraw: impostorDraw(match) ?? lastImpostorDraw })),
  saveStory: story => {
    const { match, history, activeId } = get();
    if (!match || !story || localSync.view(match, activeId).shareText !== story) return false;
    const clean = story.slice(0, 30_000);
    const combined = match.story ? (match.story.includes(clean) ? match.story : match.story + '\n\n' + clean) : clean;
    set({ match: { ...match, story: combined }, history: history.map(record => record.id === match.id ? { ...record, story: combined } : record) });
    return true;
  },
}), {
  name: 'caos-local-v1',
  storage: createJSONStorage(() => AsyncStorage),
  partialize: ({ profile, onboarded, preferences, room, match, history, activeId, lastImpostorDraw }) => ({
    profile, onboarded, preferences, room, match, history, activeId, lastImpostorDraw,
  }),
}));
