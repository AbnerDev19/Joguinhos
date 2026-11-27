import { addScores, createScores, normalize, shuffle } from '../core';
import type { GameContext, GameModule, GameState, GameView } from '../core';
import { triviaCategories } from './content';
import type { Trivia } from './content';

type Answer = {
  id: string;
  text: string;
  authors: string[];
  correct: boolean;
};

interface LieState extends GameState {
  phase: 'write' | 'vote' | 'results';
  prompts: Trivia[];
  roundCount: number;
  seconds: number;
  seed: number;
  submissions: Record<string, string>;
  options: Answer[];
  votes: Record<string, string>;
  awards: Record<string, number>;
}

function answerKey(text: string): string {
  return normalize(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function makeOptions(state: LieState): Answer[] {
  const prompt = state.prompts[state.round - 1];
  const byText = new Map<string, Answer>();
  for (const player of state.players) {
    const text = state.submissions[player.id];
    if (!text) continue;
    const key = answerKey(text);
    const prior = byText.get(key);
    if (prior) {
      prior.authors.push(player.id);
    } else {
      byText.set(key, {
        id: `answer-${byText.size}`,
        text,
        authors: [player.id],
        correct: false,
      });
    }
  }
  return shuffle(
    [...byText.values(), { id: 'truth', text: prompt.answer, authors: [], correct: true }],
    state.seed + state.round * 53,
  );
}

function results(state: LieState): LieState {
  const awards = createScores(state.players);
  for (const optionId of Object.values(state.votes)) {
    const option = state.options.find((item) => item.id === optionId);
    if (!option || option.correct) continue;
    for (const author of option.authors) awards[author] += 1;
  }
  for (const [voter, option] of Object.entries(state.votes)) {
    if (option === 'truth') awards[voter] += 2;
  }
  return {
    ...state,
    phase: 'results',
    awards,
    scores: addScores(state.scores, awards),
  };
}

function canVote(state: LieState, playerId: string): boolean {
  return state.options.some((option) => !option.correct && !option.authors.includes(playerId));
}

function openVoting(state: LieState): LieState {
  const next: LieState = { ...state, phase: 'vote', options: makeOptions(state) };
  return next.players.some((player) => canVote(next, player.id)) ? next : results(next);
}

export const game: GameModule<LieState> = {
  id: 'convincing-lie',
  title: 'Mentira convincente',
  description: 'Invente uma resposta que todo mundo vai querer marcar.',
  minPlayers: 3,
  category: 'Blefe',
  duration: '8–12 min',
  color: '#F6A443',
  categories: Object.keys(triviaCategories),
  rules: [
    'Para cada pergunta, escreva uma resposta falsa que pareça verdadeira.',
    'Vote na opção que você acha verdadeira. Você não pode votar na sua própria invenção.',
    'Ganhe dois pontos por acertar e um ponto para cada pessoa que escolher a sua invenção.',
    'Respostas idênticas viram uma opção só. Cada autor ganha o ponto quando ela recebe um voto.',
  ],
  initial(ctx: GameContext): LieState {
    const selected = Object.entries(triviaCategories).find(([category]) => category === ctx.category);
    const bank = selected?.[1] ?? Object.values(triviaCategories).flat();
    const roundCount = Math.max(1, ctx.rounds);
    const prompts = Array.from(
      { length: Math.ceil(roundCount / bank.length) },
      (_, cycle) => shuffle(bank, ctx.seed + cycle * 71),
    ).flat().slice(0, roundCount);

    return {
      players: ctx.players,
      phase: 'write',
      round: 1,
      scores: createScores(ctx.players),
      complete: false,
      prompts,
      roundCount,
      seconds: ctx.seconds,
      seed: ctx.seed,
      submissions: {},
      options: [],
      votes: {},
      awards: {},
    };
  },
  view(state, playerId): GameView {
    const prompt = state.prompts[state.round - 1];
    if (state.phase === 'write') {
      const submitted = state.submissions[playerId];
      return {
        title: prompt.question,
        description: 'Invente uma resposta falsa que pareça convincente.',
        timeLimit: state.seconds,
        notes: [`${Object.keys(state.submissions).length} de ${state.players.length} respostas enviadas`],
        secret: submitted ? `Sua invenção: ${submitted}` : undefined,
        actions: submitted ? [] : [
          { id: 'lie', label: 'Enviar invenção', kind: 'text', placeholder: 'Digite sua resposta falsa' },
        ],
      };
    }
    if (state.phase === 'vote') {
      const voted = Boolean(state.votes[playerId]);
      const eligible = canVote(state, playerId);
      const count = state.players.filter((player) => canVote(state, player.id)).length;
      const description = !eligible
        ? 'Não há outra invenção para você avaliar. Aguarde o grupo.'
        : voted ? 'Seu voto está guardado. Aguarde o grupo.' : 'Qual dessas respostas é verdadeira?';
      return {
        title: prompt.question,
        description,
        timeLimit: state.seconds,
        notes: [`${Object.keys(state.votes).length} de ${count} votos enviados`],
        actions: voted || !eligible ? [] : [
          {
            id: 'vote',
            label: 'Escolher resposta',
            kind: 'choice',
            options: state.options
              .filter((option) => !option.authors.includes(playerId))
              .map((option) => ({ label: option.text, value: option.id })),
          },
        ],
      };
    }

    const count = (optionId: string) => Object.values(state.votes).filter((vote) => vote === optionId).length;
    return {
      title: 'Hora da verdade',
      description: prompt.question,
      result: true,
      entries: state.options.map((option) => {
        const authors = option.authors.map((id) => state.players.find((player) => player.id === id)?.name ?? id);
        const label = option.correct ? 'Resposta verdadeira' : `Invenção de ${authors.join(', ')}`;
        const votes = count(option.id);
        return { label, value: `${option.text} · ${votes} ${votes === 1 ? 'voto' : 'votos'}` };
      }),
      notes: state.players.map((player) => `${player.name}: +${state.awards[player.id] ?? 0} pontos`),
      actions: state.complete ? [] : [
        { id: 'next', label: state.round >= state.roundCount ? 'Ver placar' : 'Próxima rodada', kind: 'button' },
      ],
    };
  },
  act(state, action): LieState {
    if (state.complete || !state.players.some((player) => player.id === action.playerId)) return state;
    if (state.phase === 'results') {
      if (action.id !== 'next') return state;
      if (state.round >= state.roundCount) return { ...state, complete: true };
      return {
        ...state,
        round: state.round + 1,
        phase: 'write',
        submissions: {},
        options: [],
        votes: {},
        awards: {},
      };
    }
    if (state.phase === 'write') {
      if (action.id === 'timeout') return openVoting(state);
      if (action.id !== 'lie' || state.submissions[action.playerId] || typeof action.value !== 'string') return state;
      const text = action.value.trim();
      const clean = answerKey(text);
      const prompt = state.prompts[state.round - 1];
      const truthful = [prompt.answer, ...(prompt.aliases ?? [])].some((answer) => answerKey(answer) === clean);
      if (!clean || text.length > 120 || truthful) return state;

      const updated = { ...state, submissions: { ...state.submissions, [action.playerId]: text } };
      return Object.keys(updated.submissions).length === state.players.length ? openVoting(updated) : updated;
    }

    if (action.id === 'timeout') return results(state);
    if (
      action.id !== 'vote' ||
      !canVote(state, action.playerId) ||
      state.votes[action.playerId] ||
      typeof action.value !== 'string'
    ) return state;
    const option = state.options.find((item) => item.id === action.value);
    if (!option || option.authors.includes(action.playerId)) return state;

    const updated = { ...state, votes: { ...state.votes, [action.playerId]: option.id } };
    const eligible = state.players.filter((player) => canVote(state, player.id));
    return Object.keys(updated.votes).length === eligible.length ? results(updated) : updated;
  },
};

export default game;
