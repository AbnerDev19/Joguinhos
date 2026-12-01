import { addScores, createScores, normalize, shuffle } from '../core';
import type { GameContext, GameModule, GameState, GameView } from '../core';
import { identities, identityHints } from './content';

type Identity = { text: string; category: string };
type Reply = 'yes' | 'no' | 'unsure';
type IdentityTurn = {
  usedHint: boolean;
  attempts: number;
  questions: number;
  prompt: string;
  replies: Record<string, Reply>;
  feedback: string;
};

interface IdentityState extends GameState {
  phase: 'turn' | 'ask-group' | 'turn-end' | 'results';
  assignments: Record<string, Identity>[];
  roundCount: number;
  seconds: number;
  maxAttempts: number;
  maxQuestions: number;
  turnIndex: number;
  active: IdentityTurn;
  awards: Record<string, number>;
}

const aliases: Readonly<Record<string, readonly string[]>> = {
  'Alice do País das Maravilhas': ['Alice'],
  'Ariel, a sereia': ['Ariel', 'Pequena Sereia'],
  'Detetive Sherlock Holmes': ['Sherlock', 'Sherlock Holmes'],
  'Dorothy do Mágico de Oz': ['Dorothy', 'Dorothy Gale'],
  'Emília do Sítio do Picapau Amarelo': ['Emília'],
  'Fiona de Shrek': ['Fiona', 'Princesa Fiona'],
  'Frodo Bolseiro': ['Frodo'],
  'Gênio da lâmpada': ['Gênio de Aladim'],
  'Iara do folclore': ['Iara'],
  'João de João e o Pé de Feijão': ['João'],
  'Julieta Capuleto': ['Julieta'],
  'Loki da mitologia': ['Loki'],
  'Mágico de Oz': ['O Mágico de Oz'],
  'Mônica da Turma da Mônica': ['Mônica'],
  'Pocahontas da ficção': ['Pocahontas'],
  'Romeu Montecchio': ['Romeu'],
  'Saci-Pererê': ['Saci', 'Saci Pererê'],
  'Sinbad, o marujo': ['Sinbad', 'Simbad'],
  'Superman': ['Super-Homem', 'Super Homem'],
};

function freshTurn(): IdentityTurn {
  return { usedHint: false, attempts: 0, questions: 0, prompt: '', replies: {}, feedback: '' };
}

function configuredNumber(value: number | string | boolean | undefined, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, Math.floor(value)))
    : fallback;
}

function summarizeReplies(replies: Record<string, Reply>) {
  const answers = Object.values(replies);
  const yes = answers.filter((answer) => answer === 'yes').length;
  const no = answers.filter((answer) => answer === 'no').length;
  const unsure = answers.length - yes - no;
  if (!answers.length) return 'Tempo da pergunta encerrado sem respostas.';
  if (yes > answers.length / 2) return 'O grupo respondeu: sim.';
  if (no > answers.length / 2) return 'O grupo respondeu: não.';
  if (unsure > answers.length / 2) return 'O grupo respondeu: não sei.';
  return 'O grupo ficou dividido sobre a resposta.';
}

function endTurn(state: IdentityState, feedback: string, earned: number): IdentityState {
  const playerId = state.players[state.turnIndex].id;
  return {
    ...state,
    phase: 'turn-end',
    active: { ...state.active, feedback },
    scores: addScores(state.scores, { [playerId]: earned }),
    awards: { ...state.awards, [playerId]: (state.awards[playerId] ?? 0) + earned },
  };
}

export const game: GameModule<IdentityState> = {
  id: 'who-am-i',
  title: 'Quem sou eu?',
  description: 'Todo mundo vê sua identidade. Você tem de descobri-la com perguntas.',
  minPlayers: 2,
  category: 'Dedução',
  duration: '10–18 min',
  color: '#74B5FF',
  categories: Object.keys(identities),
  settings: [
    { id: 'attempts', label: 'Palpites por pessoa', type: 'number', defaultValue: 2, min: 1, max: 5 },
    { id: 'questions', label: 'Perguntas por pessoa', type: 'number', defaultValue: 3, min: 1, max: 5 },
  ],
  rules: [
    'Você pode ver as identidades de todas as outras pessoas. Descubra a sua em seu turno.',
    'Faça perguntas que o grupo pode responder com sim ou não e use os palpites disponíveis.',
    'Você pode pedir uma dica por turno. Acertar cedo e sem pista vale mais pontos.',
  ],
  initial(ctx: GameContext): IdentityState {
    const groups = Object.entries(identities);
    const selected = groups.find(([category]) => ctx.category === category);
    const bank = (selected ? [selected] : groups)
      .flatMap(([category, texts]) => texts.map((text) => ({ text, category })));
    const roundCount = Math.max(1, ctx.rounds);
    const assignments = Array.from({ length: roundCount }, (_, round) => {
      const deck = shuffle(bank, ctx.seed + round * 97);
      return Object.fromEntries(ctx.players.map((player, index) => [player.id, deck[index]]));
    });

    return {
      players: ctx.players,
      phase: 'turn',
      round: 1,
      scores: createScores(ctx.players),
      complete: false,
      assignments,
      roundCount,
      seconds: ctx.seconds,
      maxAttempts: configuredNumber(ctx.settings.attempts, 2, 1, 5),
      maxQuestions: configuredNumber(ctx.settings.questions, 3, 1, 5),
      turnIndex: 0,
      active: freshTurn(),
      awards: {},
    };
  },
  view(state, playerId): GameView {
    if (!state.players.some((player) => player.id === playerId)) {
      return { title: 'Partida em andamento', description: 'Escolha uma perspectiva da sala para continuar.' };
    }
    const activePlayer = state.players[state.turnIndex];
    const assignments = state.assignments[state.round - 1];
    const isActive = playerId === activePlayer.id;
    const privateEntries = state.players
      .filter((player) => player.id !== playerId)
      .map((player) => ({ label: player.name, value: assignments[player.id].text, playerId: player.id }));
    const actions = (view: GameView): GameView => ({ ...view, entries: privateEntries });

    if (state.phase === 'results') {
      return {
        title: 'Identidades reveladas',
        result: true,
        entries: state.players.map((player) => ({
          label: player.name,
          value: `${assignments[player.id].text} · +${state.awards[player.id] ?? 0} pontos`,
          playerId: player.id,
        })),
        actions: state.complete ? [] : [
          { id: 'next-round', label: state.round >= state.roundCount ? 'Ver placar' : 'Próxima rodada', kind: 'button' },
        ],
      };
    }

    if (state.phase === 'turn-end') {
      return actions({
        title: `Fim do turno de ${activePlayer.name}`,
        description: state.active.feedback,
        actions: [{ id: 'next-turn', label: 'Continuar', kind: 'button' }],
      });
    }

    if (state.phase === 'ask-group') {
      const voted = Boolean(state.active.replies[playerId]);
      return actions({
        title: state.active.prompt,
        description: isActive ? 'O grupo está decidindo a resposta.' : `Responda à pergunta de ${activePlayer.name}.`,
        timeLimit: Math.max(10, Math.round(state.seconds / 2)),
        notes: [`${Object.keys(state.active.replies).length} de ${state.players.length - 1} respostas`],
        actions: isActive || voted ? [] : [
          {
            id: 'reply',
            label: 'Responder ao grupo',
            kind: 'choice',
            options: [
              { label: 'Sim', value: 'yes' },
              { label: 'Não', value: 'no' },
              { label: 'Não sei', value: 'unsure' },
            ],
          },
        ],
      });
    }

    const own = assignments[playerId];
    const wordCount = own.text.split(/\s+/).length;
    const secret = isActive && state.active.usedHint
      ? `${identityHints[own.category]} A identidade tem ${wordCount} ${wordCount === 1 ? 'palavra' : 'palavras'}.`
      : undefined;
    const remainingQuestions = state.maxQuestions - state.active.questions;
    const remainingAttempts = state.maxAttempts - state.active.attempts;
    const notes = [`${remainingQuestions} ${remainingQuestions === 1 ? 'pergunta' : 'perguntas'} · ${remainingAttempts} ${remainingAttempts === 1 ? 'palpite' : 'palpites'}`];
    if (state.active.feedback) notes.push(state.active.feedback);

    return actions({
      title: isActive ? 'Qual é sua identidade?' : `Vez de ${activePlayer.name}`,
      description: isActive ? 'Faça uma pergunta de sim ou não, ou arrisque um palpite.' : 'Aguarde a próxima pergunta ou palpite.',
      timeLimit: state.seconds,
      secret,
      notes,
      actions: !isActive ? [] : [
        ...(remainingQuestions ? [
          { id: 'ask', label: 'Perguntar ao grupo', kind: 'text' as const, placeholder: 'Ex.: Eu sou um animal?' },
        ] : []),
        { id: 'guess', label: 'Dar palpite', kind: 'text', placeholder: 'Quem você acha que é?' },
        ...(!state.active.usedHint ? [{ id: 'hint', label: 'Pedir dica', kind: 'button' as const }] : []),
      ],
    });
  },
  act(state, action): IdentityState {
    if (state.complete || !state.players.some((player) => player.id === action.playerId)) return state;
    if (state.phase === 'results') {
      if (action.id !== 'next-round') return state;
      if (state.round >= state.roundCount) return { ...state, complete: true };
      return {
        ...state,
        phase: 'turn',
        round: state.round + 1,
        turnIndex: 0,
        active: freshTurn(),
        awards: {},
      };
    }
    if (state.phase === 'turn-end') {
      if (action.id !== 'next-turn') return state;
      if (state.turnIndex >= state.players.length - 1) return { ...state, phase: 'results' };
      return {
        ...state,
        phase: 'turn',
        turnIndex: state.turnIndex + 1,
        active: freshTurn(),
      };
    }

    const activePlayer = state.players[state.turnIndex];
    const isActive = action.playerId === activePlayer.id;
    if (state.phase === 'ask-group') {
      const finish = (replies: Record<string, Reply>): IdentityState => ({
        ...state,
        phase: 'turn',
        active: { ...state.active, replies, feedback: summarizeReplies(replies) },
      });
      if (action.id === 'timeout') return finish(state.active.replies);
      if (
        isActive ||
        action.id !== 'reply' ||
        state.active.replies[action.playerId] ||
        (action.value !== 'yes' && action.value !== 'no' && action.value !== 'unsure')
      ) return state;

      const replies: Record<string, Reply> = { ...state.active.replies, [action.playerId]: action.value };
      return Object.keys(replies).length >= state.players.length - 1
        ? finish(replies)
        : { ...state, active: { ...state.active, replies } };
    }

    if (action.id === 'timeout') return endTurn(state, 'O tempo do turno acabou.', 0);
    if (!isActive) return state;
    if (action.id === 'hint' && !state.active.usedHint) {
      return { ...state, active: { ...state.active, usedHint: true } };
    }

    if (typeof action.value !== 'string') return state;
    const value = action.value.trim();
    if (!normalize(value) || value.length > 140) return state;
    if (action.id === 'ask' && state.active.questions < state.maxQuestions) {
      return {
        ...state,
        phase: 'ask-group',
        active: { ...state.active, prompt: value, questions: state.active.questions + 1, replies: {} },
      };
    }
    if (action.id !== 'guess') return state;

    const identity = state.assignments[state.round - 1][activePlayer.id].text;
    const correct = [identity, ...(aliases[identity] ?? [])].some((name) => normalize(name) === normalize(value));
    if (correct) {
      const earned = Math.max(1, 10 - state.active.attempts * 2 - state.active.questions - (state.active.usedHint ? 2 : 0));
      return endTurn(state, `${activePlayer.name} acertou e ganhou ${earned} pontos!`, earned);
    }

    const attempts = state.active.attempts + 1;
    if (attempts >= state.maxAttempts) return endTurn(state, 'Os palpites deste turno acabaram.', 0);
    return { ...state, active: { ...state.active, attempts, feedback: 'Esse palpite passou longe!' } };
  },
};

export default game;
