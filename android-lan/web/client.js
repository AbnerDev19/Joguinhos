const native = typeof CaosHost !== 'undefined' ? CaosHost : null;
const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const gameSetup = { theme: '', count: 1, rounds: 3 };
let token = '';
try { token = sessionStorage.getItem('caos-lan-player') || ''; } catch {}
let current;
let room;
let address = '';
let signature = '';
let sending = false;
let polling = false;
let cardOpen = false;
let name = '';
let draft = '';
let localDeadline = null;
let chatSignature = '';

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function panel(title) {
  const element = node('section', '', 'panel');
  if (title) element.append(node('h2', title));
  app.append(element);
  return element;
}
function button(label, run, secondary = false) {
  const element = node('button', label, secondary ? 'secondary' : '');
  element.type = 'button';
  element.addEventListener('click', run);
  return element;
}
function select(parent, label, value, options, choose) {
  const field = node('label', label);
  const menu = node('select');
  menu.id = 'opcao-' + label.toLocaleLowerCase('pt-BR').replace(/\s+/g, '-');
  field.htmlFor = menu.id;
  options.forEach(([key, name]) => {
    const option = node('option', name);
    option.value = key;
    menu.append(option);
  });
  menu.value = value;
  menu.addEventListener('change', () => choose(menu.value));
  parent.append(field, menu);
}

function render(force = false) {
  if (!current) return;
  const { view: game, revision, serverTime, ...room } = current;
  const { messages, ...gameScreen } = game || {};
  const key = JSON.stringify([room, gameScreen, cardOpen, address]);
  if (!force && signature === key) {
    renderChat(messages);
    updateClock();
    return;
  }
  signature = key;
  app.replaceChildren();
  const view = current;

  if (native && view.me && view.phase === 'lobby') {
    const invitation = panel('Convide a galera');
    if (address) {
      invitation.append(node('p', 'Na mesma rede Wi-Fi, aponte a câmera do celular para o QR Code.'),
        globalThis.caosInviteQr(address), node('code', address),
        button('Compartilhar endereço', () => native.share(), true));
    } else {
      invitation.append(node('p', 'Conecte este Android a um Wi-Fi e mantenha o app aberto.'),
        button('Verificar Wi-Fi', () => { address = native.address(); render(true); }, true));
    }
  }

  if (!view.me) {
    const form = node('form');
    const field = node('label', 'Seu nome');
    const input = node('input');
    input.value = name;
    input.autocomplete = 'nickname';
    input.maxLength = 24;
    input.required = true;
    input.addEventListener('input', () => { name = input.value; });
    field.append(input);
    const join = node('button', native ? 'Criar sala local' : 'Entrar na sala');
    join.type = 'submit';
    form.append(field, join);
    form.addEventListener('submit', event => {
      event.preventDefault();
      void send(native ? 'open' : 'join', { name });
    });
    panel(native ? 'Você é o anfitrião' : 'Entrar na sala').append(form);
    return;
  }

  if (view.phase === 'lobby') {
    const lobby = panel('Jogadores na sala');
    const list = node('ul');
    view.players.forEach(player => list.append(node('li', player.name)));
    lobby.append(list);
    if (!view.host) {
      lobby.append(node('p', 'Aguardando o anfitrião começar.'),
        button('Sair da sala', () => send('leave'), true));
      return;
    }
    const setup = panel('Configurar rodada');
    select(setup, 'Tema', gameSetup.theme, [['', 'Tema surpresa'], ...view.themes.map(theme => [theme, theme])], theme => { gameSetup.theme = theme; });
    select(setup, 'Impostores', String(Math.min(view.maxImpostors, gameSetup.count)),
      Array.from({ length: view.maxImpostors }, (_, index) => [String(index + 1), String(index + 1)]), count => { gameSetup.count = Number(count); });
    select(setup, 'Rodadas', String(gameSetup.rounds), [1, 3, 5].map(rounds => [String(rounds), String(rounds)]), rounds => { gameSetup.rounds = Number(rounds); });
    const start = button('Começar a jogar', () => send('start', { ...gameSetup, count: Math.min(view.maxImpostors, gameSetup.count) }));
    start.disabled = view.players.length < 3;
    setup.append(start);
    if (start.disabled) setup.append(node('p', 'São necessários pelo menos três jogadores.', 'muted'));
    return;
  }

  const round = panel('Rodada ' + view.round);
  round.append(node('h3', game.title));
  if (game.description) round.append(node('p', game.description));
  if (view.deadline !== null) {
    const clock = node('p', '', view.phase === 'countdown' ? 'countdown' : 'muted');
    clock.id = 'clock';
    round.append(clock);
    updateClock();
  }
  if (game.secret) {
    if (cardOpen || view.phase !== 'reveal') {
      round.append(node('p', game.secret, 'card'));
      (game.notes || []).forEach(note => round.append(node('p', note, 'muted')));
    } else {
      round.append(button('Ver meu cartão', () => { cardOpen = true; render(); }));
    }
  } else {
    (game.notes || []).forEach(note => round.append(node('p', note, 'muted')));
  }
  if (game.entries?.length) {
    const entries = node('ul', '', 'entries');
    game.entries.forEach(entry => {
      const item = node('li');
      item.append(node('strong', entry.label), node('div', entry.value));
      entries.append(item);
    });
    round.append(entries);
  }
  if (messages) {
    const chat = node('div', '', 'chat');
    chat.id = 'chat';
    chat.setAttribute('role', 'log');
    chat.setAttribute('aria-label', 'Chat da rodada');
    round.append(chat);
    chatSignature = '';
    renderChat(messages);
  }

  for (const action of game.actions || []) {
    if (action.id === 'next' || (action.id === 'seen' && !cardOpen)) continue;
    if (action.kind === 'text') {
      const form = node('form');
      const label = node('label', action.id === 'chat' ? 'Sua mensagem' : 'Sua resposta');
      const input = node('input');
      input.placeholder = action.placeholder;
      input.maxLength = action.maxLength ?? 80;
      input.value = draft;
      input.required = true;
      input.addEventListener('input', () => { draft = input.value; });
      label.append(input);
      const submit = node('button', action.label);
      submit.type = 'submit';
      form.append(label, submit);
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (draft.trim()) void send(action.id, { value: draft });
      });
      round.append(form);
    } else if (action.kind === 'choice') {
      const choices = node('div', '', 'choices');
      action.options.forEach(option => choices.append(button(option.label, () => send(action.id, { value: option.value }), true)));
      round.append(choices);
    } else {
      round.append(button(action.label, () => send(action.id)));
    }
  }

  if (view.phase === 'result') {
    if (view.host) {
      select(round, 'Tema da próxima rodada', gameSetup.theme,
        [['', 'Tema surpresa'], ...view.themes.map(theme => [theme, theme])], theme => { gameSetup.theme = theme; });
      round.append(button(view.finished ? 'Jogar novamente' : 'Próxima rodada', () => send('next', { theme: gameSetup.theme })));
    } else if (!view.finished) {
      round.append(node('p', 'Aguardando a próxima rodada.', 'muted'));
    }
  }
}

function updateClock() {
  const clock = document.querySelector('#clock');
  if (clock && localDeadline !== null) clock.textContent = Math.max(0, Math.ceil((localDeadline - Date.now()) / 1000)) + ' s';
}

function renderChat(messages) {
  const chat = document.querySelector('#chat');
  if (!chat || !messages) return;
  const key = JSON.stringify(messages);
  if (key === chatSignature) return;
  chatSignature = key;
  const atEnd = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 30;
  chat.replaceChildren();
  if (!messages.length) chat.append(node('p', 'Nenhuma mensagem ainda.', 'muted'));
  messages.forEach(message => {
    const item = node('div');
    item.append(node('strong', message.name), node('p', message.text));
    chat.append(item);
  });
  if (atEnd) chat.scrollTop = chat.scrollHeight;
}

async function request(action, payload = {}) {
  const body = { action, token, revision: current?.revision, turn: current?.turn, phase: current?.phase, ...payload };
  if (native) {
    const reply = room(body, true);
    if (reply.status !== 200) throw new Error(reply.body.error);
    return reply.body;
  }
  const response = await fetch('/api', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store',
  });
  const reply = await response.json();
  if (!response.ok) throw new Error(reply.error || 'Não deu para entrar na sala.');
  return reply;
}

function apply(snapshot) {
  if (current && snapshot.revision < current.revision) return;
  if (snapshot.turn !== current?.turn || snapshot.phase !== current?.phase) {
    cardOpen = false;
    draft = '';
  }
  localDeadline = snapshot.deadline === null ? null : Date.now() + snapshot.deadline - snapshot.serverTime;
  if (snapshot.phase === 'result' && current?.phase !== 'result') gameSetup.theme = snapshot.theme || '';
  current = snapshot;
  if (snapshot.token) {
    token = snapshot.token;
    try { sessionStorage.setItem('caos-lan-player', token); } catch {}
  }
  render();
}
async function send(action, payload) {
  if (sending) return;
  sending = true;
  notice.textContent = '';
  try {
    const snapshot = await request(action, payload);
    if (action === 'leave') {
      token = '';
      try { sessionStorage.removeItem('caos-lan-player'); } catch {}
    }
    if (action === 'chat') {
      const input = app.querySelector('form input');
      if (draft === payload.value) {
        draft = '';
        if (input) input.value = '';
      }
    }
    if (action === 'seen') cardOpen = false;
    apply(snapshot);
  } catch (error) {
    notice.textContent = error.message || 'Não deu para conectar.';
  } finally { sending = false; }
}
async function update() {
  if (sending || polling) return;
  polling = true;
  try {
    if (native) address = native.address();
    apply(await request('view'));
    if (notice.dataset.offline) { delete notice.dataset.offline; notice.textContent = ''; }
  } catch {
    notice.dataset.offline = '1';
    notice.textContent = 'Confira se o anfitrião está na mesma rede e com o app aberto.';
  } finally { polling = false; }
}

if (native) {
  const loader = node('script');
  loader.src = 'server.js';
  loader.onload = () => { room = globalThis.caosRoom; void update(); setInterval(update, 1200); };
  loader.onerror = () => { app.textContent = 'Não foi possível abrir o servidor no Android.'; };
  document.body.append(loader);
} else {
  void update();
  setInterval(update, 1200);
}

setInterval(updateClock, 200);
