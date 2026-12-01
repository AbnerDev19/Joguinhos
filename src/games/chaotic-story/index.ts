import { createScores, shuffle } from '../core';
import type { GameModule, GamePlayer, GameState, GameView } from '../core';
import { openingsFor, storyPrompts } from './content';

interface Passage {
  playerId: string;
  text: string;
}

interface Story {
  opening: string;
  passages: Passage[];
}

interface StoryState extends GameState {
  mode: 'write' | 'reveal' | 'finished';
  totalRounds: number;
  seconds: number;
  genre: string;
  authorOrder: string[];
  openings: string[];
  stories: Story[];
  revealCount: number;
}

const authorAt = (state: StoryState, turn: number): string | undefined =>
  state.authorOrder[(turn + state.round - 1) % state.authorOrder.length];

function recentContext(text: string): string {
  const words = text.split(/\s+/);
  const clipped = words.slice(-12).join(' ');
  return clipped.length > 120 ? `…${clipped.slice(-120)}` : words.length > 12 ? `… ${clipped}` : clipped;
}

const nameOf = (players: GamePlayer[], id: string) => players.find((player) => player.id === id)?.name ?? 'Jogador';

function resultView(state: StoryState, playerId: string): GameView {
  const story = state.stories[state.round - 1];
  const visible = state.complete ? state.stories : [story];
  const fullyRevealed = state.revealCount >= story.passages.length;
  const shareText = visible.map((item, index) => {
    const round = state.complete ? index + 1 : state.round;
    return [
      `${state.genre} · História ${round}`,
      item.opening,
      ...item.passages.filter(({ text }) => text).map(({ playerId: id, text }) => `${nameOf(state.players, id)}: ${text}`),
    ].join('\n\n');
  }).join('\n\n');

  return {
    title: state.complete ? 'Histórias completas' : 'A história completa',
    description: state.complete ? 'Leve a narrativa da sala com você.' : story.opening,
    entries: visible.flatMap((item, index) => [
      ...(state.complete ? [{ label: `História ${index + 1}`, value: item.opening }] : []),
      ...item.passages.slice(0, state.complete ? item.passages.length : state.revealCount).map(({ playerId: id, text }) => ({
        label: nameOf(state.players, id),
        value: text || 'Passou a vez',
        playerId: id,
      })),
    ]),
    shareText: fullyRevealed ? shareText : undefined,
    result: true,
    actions: !state.complete && state.players.some((player) => player.id === playerId) ? [{
      id: 'next', kind: 'button',
      label: !fullyRevealed ? 'Revelar próximo trecho'
        : state.round < state.totalRounds ? 'Começar outra história' : 'Concluir histórias',
    }] : [],
  };
}

export const game: GameModule<StoryState> = {
  id: 'chaotic-story',
  title: 'História caótica',
  description: 'Continue a história com um único fragmento. Só no final o grupo descobre o enredo inteiro.',
  minPlayers: 3,
  category: 'CRIATIVIDADE',
  duration: '5–15 min',
  color: '#FFD166',
  cooperative: true,
  categories: Object.keys(storyPrompts),
  rules: [
    'Uma pessoa recebe a premissa e escreve o primeiro trecho.',
    'Cada pessoa seguinte vê apenas as últimas palavras da contribuição mais recente.',
    'Depois que todos escreverem, revelem os trechos e compartilhem a história em grupo.',
  ],
  initial(ctx) {
    const supplied = ctx.customContent.map((text) => text.trim().slice(0, 280)).filter(Boolean);
    const openings = [...shuffle(supplied, ctx.seed), ...shuffle(openingsFor(ctx.category), ctx.seed + 1)];
    return {
      phase: 'write-0',
      mode: 'write',
      round: 1,
      totalRounds: Math.max(1, Math.trunc(ctx.rounds)),
      seconds: Math.max(15, Math.trunc(ctx.seconds)),
      players: ctx.players,
      scores: createScores(ctx.players),
      genre: Object.prototype.hasOwnProperty.call(storyPrompts, ctx.category) ? ctx.category : 'Gêneros mistos',
      authorOrder: shuffle(ctx.players.map(({ id }) => id), ctx.seed + 2),
      openings,
      stories: [{ opening: openings[0] ?? 'Uma porta apareceu onde havia uma janela.', passages: [] }],
      revealCount: 0,
      complete: false,
    };
  },
  view(state, playerId) {
    if (state.mode !== 'write') return resultView(state, playerId);
    const story = state.stories[state.round - 1];
    const turn = story.passages.length;
    const author = authorAt(state, turn);
    const notes = [`Trecho ${turn + 1} de ${state.players.length}`, state.genre];
    if (playerId !== author) {
      return {
        title: 'Uma história está nascendo',
        description: `${nameOf(state.players, author ?? '')} está escrevendo.`,
        notes, timeLimit: state.seconds,
      };
    }
    const recent = story.passages.findLast(({ text }) => text)?.text;
    return {
      title: turn === 0 ? 'Comece a história' : turn + 1 === state.players.length ? 'Escreva o final' : 'Continue a história',
      description: recent ? 'Você recebe só as últimas palavras do trecho anterior.' : 'Use a premissa para começar a narrativa.',
      secret: recent ? recentContext(recent) : story.opening,
      notes,
      timeLimit: state.seconds,
      actions: [{ id: 'write', kind: 'text', label: 'Enviar trecho', placeholder: 'Escreva até 280 caracteres' }],
    };
  },
  act(state, action) {
    const { id, playerId, value } = action;
    if (state.complete || !state.players.some((player) => player.id === playerId)) return state;

    const story = state.stories[state.round - 1];
    if (state.mode === 'reveal') {
      if (id !== 'next') return state;
      if (state.revealCount < story.passages.length) {
        const revealCount = state.revealCount + 1;
        return { ...state, phase: `reveal-${revealCount}`, revealCount };
      }
      if (state.round >= state.totalRounds) return { ...state, phase: 'finished', mode: 'finished', complete: true };
      const opening = state.openings[state.round % state.openings.length] ?? story.opening;
      return {
        ...state, phase: 'write-0', mode: 'write', round: state.round + 1,
        stories: [...state.stories, { opening, passages: [] }], revealCount: 0,
      };
    }

    const author = authorAt(state, story.passages.length);
    if (!author) return state;
    const text = typeof value === 'string' ? value.trim() : '';
    if (id !== 'timeout' && (id !== 'write' || playerId !== author || !text || text.length > 280)) return state;
    const passages = [...story.passages, { playerId: author, text: id === 'timeout' ? '' : text }];
    const stories = [...state.stories.slice(0, -1), { ...story, passages }];
    const isFinished = passages.length >= state.players.length;
    return {
      ...state, stories, phase: isFinished ? 'reveal-1' : `write-${passages.length}`,
      mode: isFinished ? 'reveal' : 'write', revealCount: isFinished ? 1 : 0,
    };
  },
};

export default game;
