import { addScores, createScores, normalize, shuffle } from '../core';
import type { GameContext, GameModule, GameState, GameView } from '../core';
import { stopCategories, stopLetters } from './content';

type Candidate = {
  id: string;
  category: string;
  text: string;
  authors: string[];
};

interface StopState extends GameState {
  phase: 'write' | 'review' | 'results';
  letters: string[];
  categories: string[];
  seconds: number;
  roundCount: number;
  submissions: Record<string, Record<string, string>>;
  candidates: Candidate[];
  flagged: Record<string, string[]>;
  reviewed: string[];
  awards: Record<string, number>;
  details: Record<string, string>;
}

function canReview(state: StopState, candidate: Candidate, playerId: string): boolean {
  return candidate.authors.length === state.players.length || !candidate.authors.includes(playerId);
}

function score(state: StopState): StopState {
  const awards = createScores(state.players);
  const details: Record<string, string> = {};
  for (const candidate of state.candidates) {
    const eligible = state.reviewed.filter((id) => canReview(state, candidate, id));
    const objections = eligible.filter((id) => state.flagged[id]?.includes(candidate.id)).length;
    const valid = objections <= eligible.length / 2;
    const points = !valid ? 0 : candidate.authors.length > 1 ? 5 : 10;
    for (const author of candidate.authors) awards[author] += points;
    details[candidate.id] = valid ? (points === 5 ? 'Repetida · 5 pts' : 'Única · 10 pts') : 'Rejeitada · 0 pts';
  }
  return { ...state, phase: 'results', awards, details, scores: addScores(state.scores, awards) };
}

function openReview(state: StopState): StopState {
  const letter = state.letters[state.round - 1].toLowerCase();
  const candidates: Candidate[] = [];
  for (let i = 0; i < state.categories.length; i += 1) {
    const byAnswer = new Map<string, Candidate>();
    for (const player of state.players) {
      const text = state.submissions[player.id]?.[String(i)] ?? '';
      const answer = normalize(text);
      if (!answer.startsWith(letter)) continue;
      const previous = byAnswer.get(answer);
      if (previous) {
        previous.authors.push(player.id);
        continue;
      }
      const candidate: Candidate = {
        id: String(candidates.length),
        category: state.categories[i],
        text,
        authors: [player.id],
      };
      byAnswer.set(answer, candidate);
      candidates.push(candidate);
    }
  }
  const next = { ...state, phase: 'review' as const, candidates };
  return candidates.length ? next : score(next);
}

function describeCandidate(state: StopState, candidate: Candidate) {
  const authors = candidate.authors.map((id) => state.players.find((player) => player.id === id)?.name ?? id);
  return { label: candidate.category, value: `${candidate.text} · ${authors.join(', ')}` };
}

export const game: GameModule<StopState> = {
  id: 'stop',
  title: 'Stop — Adedonha',
  description: 'Uma letra, várias categorias e só alguns segundos para pensar.',
  minPlayers: 2,
  category: 'Palavras',
  duration: '6–12 min',
  color: '#F7CD4E',
  categories: ['Geral', 'Rápido', 'Cultura', 'Natureza'],
  settings: [{ id: 'categoryCount', label: 'Categorias por rodada', type: 'number', defaultValue: 5, min: 2, max: 8 }],
  rules: [
    'Cada rodada começa com uma letra sorteada. Preencha as categorias com palavras que começam com ela.',
    'Salve suas respostas para registrá-las ou aperte STOP para salvar e encerrar a escrita para todo mundo.',
    'Na revisão, marque as respostas que não se encaixam na categoria. A maioria decide se elas valem.',
    'Uma resposta válida e única vale 10 pontos. Respostas repetidas valem 5. Respostas vazias, rejeitadas ou que começam com outra letra valem 0.',
  ],
  initial(ctx: GameContext): StopState {
    const roundCount = Math.max(1, ctx.rounds);
    const letters = Array.from(
      { length: Math.ceil(roundCount / stopLetters.length) },
      (_, cycle) => shuffle(stopLetters, ctx.seed + cycle * 113),
    ).flat().slice(0, roundCount);
    const thematic: Record<string, readonly string[]> = {
      Rápido: stopCategories.slice(0, 7),
      Cultura: stopCategories.slice(30, 38),
      Natureza: ['Animal', 'Ave', 'Mamífero', 'Invertebrado', 'Flor', 'Árvore', 'Fruta', 'Legume ou verdura'],
    };
    const bank = Object.entries(thematic).find(([category]) => category === ctx.category)?.[1] ?? stopCategories;
    const count = typeof ctx.settings.categoryCount === 'number' && Number.isFinite(ctx.settings.categoryCount)
      ? ctx.settings.categoryCount
      : 5;
    const seen = new Set<string>();
    const categories = [...ctx.customContent, ...shuffle(bank, ctx.seed + 17)]
      .map((category) => category.trim().slice(0, 50))
      .filter((category) => {
        const key = normalize(category);
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, Math.min(8, Math.max(2, Math.floor(count))));

    return {
      players: ctx.players,
      phase: 'write',
      round: 1,
      scores: createScores(ctx.players),
      complete: false,
      letters,
      categories,
      seconds: ctx.seconds,
      roundCount,
      submissions: {},
      candidates: [],
      flagged: {},
      reviewed: [],
      awards: {},
      details: {},
    };
  },
  view(state, playerId): GameView {
    if (state.phase === 'write') {
      const letter = state.letters[state.round - 1];
      const submission = state.submissions[playerId];
      return {
        title: `Letra ${letter}`,
        description: submission
          ? 'Respostas salvas. Você pode parar a rodada ou aguardar o grupo.'
          : `Preencha as categorias com palavras começando com ${letter}. Salve as respostas ou encerre a rodada com STOP.`,
        notes: [`${Object.keys(state.submissions).length} de ${state.players.length} folhas salvas`],
        timeLimit: state.seconds,
        entries: submission
          ? state.categories.map((label, i) => ({ label, value: submission[String(i)] || 'Em branco' }))
          : undefined,
        actions: submission ? [
          { id: 'stop', label: 'STOP!', kind: 'button' },
        ] : [
          {
            id: 'submit',
            label: 'Salvar respostas',
            kind: 'fields',
            secondary: { id: 'stop', label: 'STOP!' },
            fields: state.categories.map((label, i) => ({ id: String(i), label, placeholder: letter + '…' })),
          },
        ],
      };
    }

    if (state.phase === 'review') {
      const reviewed = state.reviewed.includes(playerId);
      const flagged = state.flagged[playerId] ?? [];
      const eligible = state.candidates.filter((candidate) => canReview(state, candidate, playerId));
      return {
        title: 'Revisão do grupo',
        description: reviewed
          ? 'Sua revisão foi registrada. Aguarde as demais pessoas.'
          : 'Marque as respostas fora da categoria. Toque novamente para desmarcar.',
        timeLimit: state.seconds,
        notes: [`${state.reviewed.length} de ${state.players.length} revisões concluídas`],
        entries: state.candidates.map((candidate) => describeCandidate(state, candidate)),
        actions: reviewed ? [] : [
          ...(eligible.length ? [{
            id: 'flag',
            label: 'Marcar ou desmarcar',
            kind: 'choice' as const,
            options: eligible.map((candidate) => ({
              label: `${flagged.includes(candidate.id) ? 'Marcada: ' : ''}${candidate.category} · ${candidate.text}`,
              value: candidate.id,
            })),
          }] : []),
          { id: 'review', label: 'Concluir revisão', kind: 'button' },
        ],
      };
    }

    return {
      title: 'Pontuação da rodada',
      description: 'As respostas sem a letra sorteada ou em branco recebem zero.',
      result: true,
      entries: state.candidates.map((candidate) => {
        const entry = describeCandidate(state, candidate);
        return { label: entry.label, value: `${entry.value} · ${state.details[candidate.id]}` };
      }),
      notes: state.players.map((player) => `${player.name}: +${state.awards[player.id] ?? 0} pontos`),
      actions: state.complete ? [] : [
        { id: 'next', label: state.round >= state.roundCount ? 'Ver placar' : 'Próxima letra', kind: 'button' },
      ],
    };
  },
  act(state, action): StopState {
    if (state.complete || !state.players.some((player) => player.id === action.playerId)) return state;
    if (state.phase === 'results') {
      if (action.id !== 'next') return state;
      if (state.round >= state.roundCount) return { ...state, complete: true };
      return {
        ...state,
        round: state.round + 1,
        phase: 'write',
        submissions: {},
        candidates: [],
        flagged: {},
        reviewed: [],
        awards: {},
        details: {},
      };
    }

    if (state.phase === 'write') {
      if (action.id === 'timeout') return openReview(state);
      const stopping = action.id === 'stop';
      if (state.submissions[action.playerId]) return stopping ? openReview(state) : state;
      if (
        (!stopping && action.id !== 'submit') ||
        !action.value ||
        typeof action.value !== 'object' ||
        'strokes' in action.value
      ) return state;
      const inputs = action.value as Record<string, unknown>;
      const answers = Object.fromEntries(
        state.categories.map((_, i) => {
          const input = inputs[String(i)];
          return [String(i), typeof input === 'string' ? input.trim().slice(0, 70) : ''];
        }),
      );
      const next = { ...state, submissions: { ...state.submissions, [action.playerId]: answers } };
      return stopping || Object.keys(next.submissions).length === state.players.length ? openReview(next) : next;
    }

    if (action.id === 'timeout') return score(state);
    if (state.reviewed.includes(action.playerId)) return state;
    if (action.id === 'review') {
      const reviewed = [...state.reviewed, action.playerId];
      const next = { ...state, reviewed };
      return reviewed.length === state.players.length ? score(next) : next;
    }
    if (action.id !== 'flag' || typeof action.value !== 'string') return state;
    const candidate = state.candidates.find((item) => item.id === action.value);
    if (!candidate || !canReview(state, candidate, action.playerId)) return state;
    const flagged = state.flagged[action.playerId] ?? [];
    const updated = flagged.includes(candidate.id)
      ? flagged.filter((id) => id !== candidate.id)
      : [...flagged, candidate.id];
    return { ...state, flagged: { ...state.flagged, [action.playerId]: updated } };
  },
};

export default game;
