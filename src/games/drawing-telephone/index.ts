import { createScores, shuffle } from '../core';
import type { Drawing, GameAction, GameModule, GameState, GameView } from '../core';
import { drawingSuggestions, suggestionsFor } from './content';

type Turn = {
  playerId: string;
} & ({ type: 'text'; text: string } | { type: 'drawing'; drawing: Drawing });

interface TelephoneState extends GameState {
  mode: 'pass' | 'reveal' | 'finished';
  totalRounds: number;
  seconds: number;
  step: number;
  revealIndex: number;
  revealStep: number;
  chains: Turn[][];
  previousRounds: Turn[][][];
  pending: Partial<Record<string, Turn>>;
  suggestions: readonly string[];
}

const emptyDrawing: Drawing = { strokes: [] };

function playerChain(state: TelephoneState, playerId: string): number {
  const position = state.players.findIndex((player) => player.id === playerId);
  return (position - state.step + state.players.length) % state.players.length;
}

function readDrawing(value: GameAction['value']): Drawing | undefined {
  if (!value || typeof value !== 'object' || !Array.isArray(value.strokes)) return;
  if (!value.strokes.length || value.strokes.length > 450) return;
  const strokes = (value as Drawing).strokes;
  let points = 0;

  for (const stroke of strokes) {
    if (!stroke || !/^#[0-9a-f]{6}$/i.test(stroke.color) ||
      !Number.isFinite(stroke.width) || stroke.width <= 0 || stroke.width > 100 ||
      !Array.isArray(stroke.points) || !stroke.points.length) return;

    for (const point of stroke.points) {
      if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1) return;
      points += 1;
      if (points > 25000) return;
    }
  }

  return {
    strokes: strokes.map(({ color, width, points }) => ({
      color, width, points: points.map(({ x, y }) => ({ x, y })),
    })),
  };
}

function suggestion(state: TelephoneState, chainIndex: number): string {
  const index = (state.round - 1) * state.players.length + chainIndex;
  return state.suggestions[index % state.suggestions.length] ?? 'Uma capivara pilotando um balão';
}

function reveal(state: TelephoneState, playerId: string): GameView {
  const chain = state.chains[state.revealIndex] ?? [];
  const visibleTurns = chain.slice(0, state.revealStep + 1);
  const name = (id: string) => state.players.find((player) => player.id === id)?.name ?? 'Jogador';
  const origin = chain[0] ? name(chain[0].playerId) : '';
  const stage = state.revealIndex + 1;

  const summary = (turn: Turn): string =>
    turn.type === 'text' ? turn.text : turn.drawing.strokes.length ? 'Desenho' : 'Sem desenho';
  const entry = (turn: Turn, index: number) => ({
    playerId: turn.playerId,
    label: `${index + 1}. ${name(turn.playerId)}`,
    value: summary(turn),
    drawing: turn.type === 'drawing' && turn.drawing.strokes.length ? turn.drawing : undefined,
  });

  if (state.complete) {
    const rounds = [...state.previousRounds, state.chains];
    return {
      title: 'Álbum completo',
      description: 'As frases deram a volta completa pela sala.',
      entries: rounds.flatMap((chains, round) => chains.flatMap((turns, sequence) =>
        turns.map((turn, index) => ({
          ...entry(turn, index), label: `Rodada ${round + 1} · Sequência ${sequence + 1} · ${name(turn.playerId)}`,
        })),
      )),
      shareText: rounds.map((chains, round) => `Rodada ${round + 1}\n${chains.map((turns, index) =>
        `Sequência ${index + 1}\n${turns.map((turn) => `${name(turn.playerId)}: ${summary(turn)}`).join('\n')}`,
      ).join('\n\n')}`).join('\n\n'),
      result: true,
    };
  }

  return {
    title: `Sequência ${stage} de ${state.chains.length}`,
    description: `A frase inicial foi de ${origin}.`,
    entries: visibleTurns.map(entry),
    actions: state.players.some((player) => player.id === playerId)
      ? [{
        id: 'next', kind: 'button',
        label: state.revealStep + 1 < chain.length
          ? 'Revelar próxima etapa'
          : stage < state.chains.length
            ? 'Próxima sequência'
            : state.round < state.totalRounds ? 'Começar outra rodada' : 'Concluir o álbum',
      }]
      : [],
    result: true,
  };
}

export const game: GameModule<TelephoneState> = {
  id: 'drawing-telephone',
  title: 'Telefone sem fio desenhado',
  description: 'Uma frase vira desenho, o desenho vira frase e ninguém sabe onde a história vai parar.',
  minPlayers: 4,
  category: 'CRIATIVIDADE',
  duration: '10–20 min',
  color: '#64C8FF',
  cooperative: true,
  categories: Object.keys(drawingSuggestions),
  rules: [
    'Escreva uma frase inicial. Todos os jogadores começam uma sequência.',
    'Desenhe a frase recebida ou interprete o desenho anterior. Só a última contribuição fica visível.',
    'Quando as sequências tiverem passado pelo grupo inteiro, revelem cada etapa do álbum.',
  ],
  initial(ctx) {
    const custom = ctx.customContent.map((line) => line.trim().slice(0, 180)).filter(Boolean);
    return {
      phase: 'pass-0',
      mode: 'pass',
      round: 1,
      totalRounds: Math.max(1, Math.trunc(ctx.rounds)),
      players: ctx.players,
      scores: createScores(ctx.players),
      seconds: Math.max(15, Math.trunc(ctx.seconds)),
      step: 0,
      revealIndex: 0,
      revealStep: 0,
      chains: ctx.players.map(() => []),
      previousRounds: [],
      pending: {},
      suggestions: [...shuffle(custom, ctx.seed), ...shuffle(suggestionsFor(ctx.category), ctx.seed + 1)],
      complete: false,
    };
  },
  view(state, playerId) {
    if (state.mode !== 'pass') return reveal(state, playerId);
    const notes = [`${Object.keys(state.pending).length} de ${state.players.length} enviaram`];
    if (!state.players.some((player) => player.id === playerId)) {
      return { title: 'Sequências em andamento', description: 'Aguarde o álbum final.', notes };
    }
    if (state.pending[playerId]) {
      return { title: 'Contribuição enviada', description: 'Aguarde as outras pessoas.', notes, timeLimit: state.seconds };
    }
    const chainIndex = playerChain(state, playerId);
    const previous = state.chains[chainIndex]?.at(-1);
    if (state.step % 2 === 1) {
      return {
        title: 'Desenhe a frase',
        description: 'Represente a ideia só com traços.',
        secret: previous?.type === 'text' ? previous.text : undefined,
        notes, timeLimit: state.seconds,
        actions: [{ id: 'submit', kind: 'drawing', label: 'Enviar desenho' }],
      };
    }
    return {
      title: state.step === 0 ? 'Escreva a primeira frase' : 'Interprete o desenho',
      description: state.step === 0 ? 'Uma cena curta já basta para começar.'
        : previous?.type === 'drawing' && previous.drawing.strokes.length
          ? 'Escreva o que você vê na imagem.' : 'O desenho não chegou. Improvise uma nova frase.',
      secret: state.step === 0 ? `Inspiração: ${suggestion(state, chainIndex)}` : undefined,
      drawing: previous?.type === 'drawing' && previous.drawing.strokes.length ? previous.drawing : undefined,
      notes, timeLimit: state.seconds,
      actions: [{ id: 'submit', kind: 'text', label: 'Enviar frase', placeholder: 'Escreva até 180 caracteres' }],
    };
  },
  act(state, action) {
    const { id, playerId, value } = action;
    if (state.complete || !state.players.some((player) => player.id === playerId)) return state;

    if (state.mode === 'reveal') {
      if (id !== 'next') return state;
      const chain = state.chains[state.revealIndex] ?? [];
      if (state.revealStep + 1 < chain.length) {
        const revealStep = state.revealStep + 1;
        return { ...state, phase: `reveal-${state.revealIndex}-${revealStep}`, revealStep };
      }
      if (state.revealIndex + 1 < state.chains.length) {
        const revealIndex = state.revealIndex + 1;
        return { ...state, phase: `reveal-${revealIndex}-0`, revealIndex, revealStep: 0 };
      }
      if (state.round >= state.totalRounds) return { ...state, phase: 'finished', mode: 'finished', complete: true };
      return {
        ...state, phase: 'pass-0', mode: 'pass', round: state.round + 1, step: 0, revealIndex: 0, revealStep: 0,
        chains: state.players.map(() => []), previousRounds: [...state.previousRounds, state.chains], pending: {},
      };
    }

    if (state.mode !== 'pass') return state;
    const drawingTurn = state.step % 2 === 1;
    const pending = { ...state.pending };

    if (id === 'timeout') {
      for (const player of state.players) {
        if (pending[player.id]) continue;
        pending[player.id] = drawingTurn
          ? { type: 'drawing', playerId: player.id, drawing: emptyDrawing }
          : { type: 'text', playerId: player.id, text: state.step === 0
            ? suggestion(state, playerChain(state, player.id)) : 'Sem interpretação' };
      }
    } else {
      if (id !== 'submit' || pending[playerId]) return state;
      if (drawingTurn) {
        const drawing = readDrawing(value);
        if (!drawing) return state;
        pending[playerId] = { type: 'drawing', playerId, drawing };
      } else {
        const text = typeof value === 'string' ? value.trim() : '';
        if (!text || text.length > 180) return state;
        pending[playerId] = { type: 'text', playerId, text };
      }
    }

    if (Object.keys(pending).length < state.players.length) return { ...state, pending };
    const chains = state.chains.map((chain, index) => {
      const player = state.players[(index + state.step) % state.players.length];
      const turn = player ? pending[player.id] : undefined;
      return turn ? [...chain, turn] : chain;
    });
    const step = state.step + 1;
    const lastStep = step >= state.players.length;
    return { ...state, chains, pending: {}, step, phase: lastStep ? 'reveal-0-0' : `pass-${step}`, mode: lastStep ? 'reveal' : 'pass' };
  },
};

export default game;
