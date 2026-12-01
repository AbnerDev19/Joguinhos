import { addScores, createScores, normalize, shuffle } from '../core';
import type { GameModule, GamePlayer, GameState, GameView } from '../core';
import { questionsFor, syncQuestions } from './content';

interface Pair {
  id: string;
  players: [string, string];
}

interface MatchRecord extends Pair {
  attempts: number;
  matches: number;
}

interface SyncState extends GameState {
  mode: 'answer' | 'validate' | 'result' | 'finished';
  totalRounds: number;
  seconds: number;
  seed: number;
  pairing: 'fixed' | 'random';
  roster: string[];
  pairs: Pair[];
  idle?: string;
  questions: string[];
  responses: Partial<Record<string, string>>;
  votes: Partial<Record<string, boolean>>;
  pendingPairIds: string[];
  matched: string[];
  ranking: Record<string, MatchRecord>;
}

const lookup = (players: readonly GamePlayer[], id: string) => players.find((player) => player.id === id)?.name ?? 'Jogador';
const labelFor = (state: SyncState, pair: Pair) => pair.players.map((id) => lookup(state.players, id)).join(' + ');

function formPairs(roster: string[], pairing: SyncState['pairing'], round: number, seed: number) {
  const odd = roster.length % 2 === 1;
  const waitingSlot = roster.length - 1;
  const startingIdle = odd ? roster[waitingSlot] : undefined;
  const byeIndex = odd ? (waitingSlot + round - 1) % roster.length : -1;
  const idle = odd ? roster[byeIndex] : undefined;

  let available = odd ? roster.slice(0, -1) : [...roster];
  if (odd && byeIndex !== waitingSlot && startingIdle) available[byeIndex] = startingIdle;
  if (pairing === 'random') available = shuffle(available, seed + round);

  const pairs: Pair[] = [];
  for (let index = 0; index + 1 < available.length; index += 2) {
    const players: [string, string] = [available[index], available[index + 1]];
    pairs.push({ players, id: JSON.stringify([...players].sort()) });
  }
  return { idle, pairs };
}

function answerText(value: string): string {
  return normalize(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function readableAnswer(state: SyncState, playerId: string): string {
  return state.responses[playerId] || 'Sem resposta';
}

function scoreRound(state: SyncState): SyncState {
  const ranking = { ...state.ranking };
  const awards: Record<string, number> = {};
  for (const pair of state.pairs) {
    const previous = ranking[pair.id];
    const matched = state.matched.includes(pair.id);
    ranking[pair.id] = {
      ...pair,
      attempts: (previous?.attempts ?? 0) + 1,
      matches: (previous?.matches ?? 0) + (matched ? 1 : 0),
    };
    if (!matched) continue;
    for (const id of pair.players) awards[id] = 10;
  }
  return { ...state, phase: 'result', mode: 'result', scores: addScores(state.scores, awards), ranking, votes: {} };
}

function reveal(state: SyncState): SyncState {
  const matched: string[] = [];
  const pendingPairIds: string[] = [];
  for (const pair of state.pairs) {
    const [left, right] = pair.players.map((id) => answerText(state.responses[id] ?? ''));
    if (!left || !right) continue;
    if (left === right) matched.push(pair.id);
    else pendingPairIds.push(pair.id);
  }
  const next = { ...state, matched, pendingPairIds };
  return pendingPairIds.length
    ? { ...next, phase: `validate-${pendingPairIds[0]}`, mode: 'validate' }
    : scoreRound(next);
}

function viewResult(state: SyncState, playerId: string): GameView {
  const ranking = Object.values(state.ranking).sort((a, b) =>
    b.matches - a.matches ||
    b.matches / b.attempts - a.matches / a.attempts ||
    labelFor(state, a).localeCompare(labelFor(state, b), 'pt-BR'),
  );
  const attempts = state.complete ? ranking.reduce((count, pair) => count + pair.attempts, 0) : state.pairs.length;
  const matches = state.complete ? ranking.reduce((count, pair) => count + pair.matches, 0) : state.matched.length;
  const percentage = attempts ? Math.round(100 * matches / attempts) : 0;
  return {
    title: state.complete ? 'Ranking das duplas' : `${percentage}% de sintonia`,
    description: state.complete ? `${percentage}% de sintonia em ${attempts} tentativas.` : `${matches} de ${attempts} duplas em sintonia nesta rodada.`,
    entries: state.complete
      ? ranking.map((pair, index) => ({
        label: `${index + 1}. ${labelFor(state, pair)}`,
        value: `${pair.matches}/${pair.attempts} acertos · ${Math.round(100 * pair.matches / pair.attempts)}% de sintonia`,
      }))
      : state.pairs.map((pair) => ({
        label: labelFor(state, pair),
        value: `${pair.players.map((id) => readableAnswer(state, id)).join(' / ')} · ${state.matched.includes(pair.id) ? '+10 pontos para cada' : 'Sem ponto'}`,
      })),
    actions: !state.complete && state.players.some((player) => player.id === playerId) ? [{
      id: 'next', kind: 'button', label: state.round < state.totalRounds ? 'Próxima pergunta' : 'Ver ranking',
    }] : [],
    result: true,
  };
}

export const game: GameModule<SyncState> = {
  id: 'sync',
  title: 'Sintonia',
  description: 'Responda sem combinar com a sua dupla e descubra o quanto vocês pensam parecido.',
  minPlayers: 2,
  category: 'CONEXÃO',
  duration: '5–12 min',
  color: '#F8AA68',
  categories: Object.keys(syncQuestions),
  settings: [{
    id: 'pairing', label: 'Formação de duplas', type: 'choice', defaultValue: 'fixed',
    options: [{ label: 'Duplas fixas', value: 'fixed' }, { label: 'Duplas aleatórias', value: 'random' }],
  }],
  rules: [
    'Cada dupla responde à mesma pergunta em segredo.',
    'A turma pode confirmar respostas equivalentes. Cada acerto vale dez pontos para os dois integrantes.',
    'Se o número de participantes for ímpar, uma pessoa descansa a cada rodada, em rodízio.',
  ],
  initial(ctx) {
    const roster = shuffle(ctx.players.map(({ id }) => id), ctx.seed);
    const pairing = ctx.settings.pairing === 'random' ? 'random' : 'fixed';
    const custom = ctx.customContent.map((line) => line.trim().slice(0, 180)).filter(Boolean);
    return {
      phase: 'answer', mode: 'answer', round: 1, totalRounds: Math.max(1, Math.trunc(ctx.rounds)),
      seconds: Math.max(10, Math.trunc(ctx.seconds)), seed: ctx.seed, pairing, roster,
      ...formPairs(roster, pairing, 1, ctx.seed),
      players: ctx.players, scores: createScores(ctx.players),
      questions: [...shuffle(custom, ctx.seed), ...shuffle(questionsFor(ctx.category), ctx.seed + 1)],
      responses: {}, votes: {}, pendingPairIds: [], matched: [], ranking: {}, complete: false,
    };
  },
  view(state, playerId) {
    if (state.mode === 'result' || state.mode === 'finished') return viewResult(state, playerId);
    const playerExists = state.players.some((player) => player.id === playerId);
    if (state.mode === 'validate') {
      const pair = state.pairs.find(({ id }) => id === state.pendingPairIds[0]);
      if (!pair) return viewResult(state, playerId);
      return {
        title: 'Vale como a mesma resposta?',
        description: `A sala decide se ${labelFor(state, pair)} acertou.`,
        timeLimit: Math.min(state.seconds, 20),
        entries: pair.players.map((id) => ({ label: lookup(state.players, id), value: readableAnswer(state, id), playerId: id })),
        notes: [`${Object.keys(state.votes).length} de ${state.players.length} votos`, 'Um empate deixa a dupla sem ponto.'],
        actions: playerExists && state.votes[playerId] === undefined ? [{
          id: 'vote', kind: 'choice', label: 'Validar equivalência', options: [
            { label: 'Sim, são equivalentes', value: 'yes' }, { label: 'São respostas diferentes', value: 'no' },
          ],
        }] : [],
      };
    }
    const pair = state.pairs.find(({ players }) => players.includes(playerId));
    const partner = pair?.players.find((id) => id !== playerId);
    const question = state.questions[(state.round - 1) % state.questions.length] ?? 'Que lanche você levaria para um piquenique?';
    const notes = [`${Object.keys(state.responses).length} de ${state.pairs.length * 2} respostas enviadas`];
    if (!partner) return { title: 'Acompanhe esta rodada', description: question, notes, timeLimit: state.seconds };
    if (state.responses[playerId] !== undefined) {
      return { title: 'Resposta enviada', description: 'Aguarde o restante da sala.', notes, timeLimit: state.seconds };
    }
    return {
      title: question,
      description: `Sua dupla nesta rodada é ${lookup(state.players, partner)}.`,
      notes, timeLimit: state.seconds,
      actions: [{ id: 'answer', kind: 'text', label: 'Enviar resposta', placeholder: 'Escreva até 80 caracteres' }],
    };
  },
  act(state, { playerId, id, value }) {
    if (state.complete || !state.players.some((player) => player.id === playerId)) return state;
    if (state.mode === 'result') {
      if (id !== 'next') return state;
      if (state.round >= state.totalRounds) return { ...state, phase: 'finished', mode: 'finished', complete: true };
      const round = state.round + 1;
      return {
        ...state, phase: 'answer', mode: 'answer', round,
        ...formPairs(state.roster, state.pairing, round, state.seed),
        responses: {}, votes: {}, pendingPairIds: [], matched: [],
      };
    }
    if (state.mode === 'validate') {
      if (id !== 'timeout' && (id !== 'vote' || state.votes[playerId] !== undefined || (value !== 'yes' && value !== 'no'))) return state;
      const votes = id === 'timeout' ? state.votes : { ...state.votes, [playerId]: value === 'yes' };
      const results = Object.values(votes);
      if (id !== 'timeout' && results.length < state.players.length) return { ...state, votes };
      const [target, ...pendingPairIds] = state.pendingPairIds;
      const agreement = results.filter(Boolean).length > state.players.length / 2;
      const matched = agreement ? [...state.matched, target] : state.matched;
      const next = { ...state, matched, pendingPairIds, votes: {} };
      return pendingPairIds.length
        ? { ...next, phase: `validate-${pendingPairIds[0]}` } : scoreRound(next);
    }
    if (state.mode !== 'answer') return state;
    if (id === 'timeout') return reveal(state);
    if (id !== 'answer' || state.responses[playerId] !== undefined ||
      !state.pairs.some(({ players }) => players.includes(playerId)) || typeof value !== 'string') return state;
    const text = value.trim();
    if (!text || text.length > 80 || !answerText(text)) return state;
    const responses = { ...state.responses, [playerId]: text };
    const next = { ...state, responses };
    return Object.keys(responses).length === state.pairs.length * 2 ? reveal(next) : next;
  },
};

export default game;
