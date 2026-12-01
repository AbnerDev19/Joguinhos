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
  const key = JSON.stringify([current, cardOpen, address]);
  if (!force && signature === key) return;
  signature = key;
  app.replaceChildren();
  const view = current;

  if (native) {
    const invitation = panel('Convide a galera');
    if (address) {
      invitation.append(node('p', 'Abra este endereço nos outros celulares conectados ao mesmo Wi-Fi.'),
        node('code', address), button('Compartilhar endereço', () => native.share(), true));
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
    const join = node('button', native ? 'Abrir sala' : 'Entrar na sala');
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
  if (view.theme) round.append(node('p', 'Tema · ' + view.theme, 'muted'));
  if (view.format && view.phase !== 'result') round.append(node('p', view.format + ' Guardem a pergunta em segredo.'));

  if (view.phase === 'result') {
    round.append(node('h3', 'Papéis revelados'), node('p', view.result.text, 'card'));
    const roles = node('ul');
    view.result.roles.forEach(role => roles.append(node('li', role.label + ' · ' + role.value)));
    round.append(roles);
    if (view.host) {
      select(round, 'Tema da próxima rodada', gameSetup.theme,
        [['', 'Tema surpresa'], ...view.themes.map(theme => [theme, theme])], theme => { gameSetup.theme = theme; });
      round.append(button('Próxima rodada', () => send('next', { theme: gameSetup.theme })));
    } else {
      round.append(node('p', 'Aguardando a próxima rodada.', 'muted'));
    }
    return;
  }

  const myCard = panel('Seu cartão');
  if (cardOpen) {
    myCard.append(node('p', view.ownCard, 'card'));
    if (view.clue) myCard.append(node('p', 'Dica · ' + view.clue, 'secret'));
    if (!view.players.find(player => player.id === view.me)?.seen) {
      myCard.append(button('Já vi', () => { cardOpen = false; void send('seen'); }));
    }
    myCard.append(button('Ocultar cartão', () => { cardOpen = false; render(); }, true));
  } else {
    myCard.append(button('Ver meu cartão', () => { cardOpen = true; render(); }));
  }
  if (view.phase === 'cards') {
    const list = node('ul');
    view.players.forEach(player => list.append(node('li', player.name + ' · ' + (player.seen ? 'Já viu' : 'Ainda não viu'),
      player.seen ? 'seen' : 'pending')));
    round.append(list);
  } else {
    const debate = panel('Ordem do debate');
    debate.append(node('p', view.discussion.text));
    const order = node('ol');
    view.discussion.order.forEach(player => order.append(node('li', player)));
    debate.append(order);
    if (view.host) debate.append(button('Revelar papéis', () => {
      if (window.confirm('A votação em voz alta terminou?')) void send('reveal-roles');
    }, true));
  }
}

async function request(action, payload = {}) {
  const body = { action, token, revision: current?.revision, turn: current?.turn, ...payload };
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
  if (snapshot.turn !== current?.turn) cardOpen = false;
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
