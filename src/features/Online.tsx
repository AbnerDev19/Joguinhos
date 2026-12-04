import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { Avatar, Back, Button, Field, Page, Panel, Tag, Toast, Txt } from '../components/ui';
import { restoreRoom, sendOnline, storeRoom } from '../services/onlineClient';
import { onlineGames, type OnlineGameId, type OnlineRoom, type RoomSession } from '../services/onlineTypes';
import { useLocal } from '../stores/local';

const localApk = 'https://github.com/AbnerDev19/Joguinhos/releases/download/caos-wifi-v0.2.0/CAOS-WiFi.apk';

export function OnlineScreen() {
  const { sala } = useLocalSearchParams<{ sala?: string }>();
  const invitedCode = typeof sala === 'string' && /^[A-Z0-9]{6}$/.test(sala) ? sala : '';
  const profile = useLocal(state => state.profile);
  const [session, setSession] = useState<RoomSession | null>(null);
  const [room, setRoom] = useState<OnlineRoom | null>(null);
  const [name, setName] = useState(profile.name);
  const [code, setCode] = useState(invitedCode);
  const [gameId, setGameId] = useState<OnlineGameId>('impostor');
  const [rounds, setRounds] = useState(3);
  const [answer, setAnswer] = useState('');
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const chatScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [clock, setClock] = useState(Date.now);
  const [clockOffset, setClockOffset] = useState(0);
  const deadline = room?.deadline ?? null;

  useEffect(() => { if (invitedCode) setCode(invitedCode); }, [invitedCode]);
  useEffect(() => {
    if (deadline === null) return;
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), 200);
    return () => clearInterval(timer);
  }, [deadline]);
  useEffect(() => { setAnswer(''); }, [room?.round, room?.phase]);

  function syncClock(snapshot: OnlineRoom) {
    const now = Date.now();
    setClock(now);
    setClockOffset(snapshot.serverTime === undefined ? 0 : snapshot.serverTime - now);
  }

  useEffect(() => {
    let active = true;
    void restoreRoom().then(value => { if (active) setSession(value); })
      .catch(() => { if (active) setError('Não foi possível restaurar a sessão deste aparelho.'); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      if (!session) return;
      try {
        const snapshot = (await sendOnline({ action: 'view', ...session })).room;
        if (active) {
          syncClock(snapshot);
          setRoom(previous => !previous || snapshot.revision >= previous.revision ? snapshot : previous);
        }
        if (active) {
          const remaining = snapshot.deadline === null ? 1000 : snapshot.deadline - (snapshot.serverTime ?? Date.now());
          timer = setTimeout(refresh, Math.max(100, Math.min(1000, remaining)));
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'A conexão falhou.');
          timer = setTimeout(refresh, 2000);
        }
      }
    }
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, [session]);

  async function perform(action: string, move?: string, value?: string) {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const result = await sendOnline(action === 'create' || action === 'join'
        ? { action, name, code, gameId, rounds }
        : { action, ...session, move, value, round: room?.round, phase: room?.phase });
      if (result.token) {
        const next = { code: result.room.code, token: result.token };
        setSession(next);
        await storeRoom(next);
      }
      syncClock(result.room);
      setRoom(previous => !previous || result.room.revision >= previous.revision ? result.room : previous);
      if (move === 'answer' || move === 'chat') setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'A conexão falhou.');
    } finally {
      setPending(false);
    }
  }

  async function exit() {
    try { await storeRoom(null); }
    catch { setError('Não foi possível remover a sessão salva deste aparelho.'); return; }
    setSession(null);
    setRoom(null);
    setCode(invitedCode);
    setAnswer('');
    setError('');
    setCopied(false);
    setInviteCopied(false);
  }

  const view = room?.view;
  const seconds = deadline === null ? null : Math.max(0, Math.ceil((deadline - clock - clockOffset) / 1000));
  const invite = Platform.OS === 'web' && session && typeof window !== 'undefined'
    ? new URL('/online?sala=' + session.code, window.location.origin).href : null;
  const game = onlineGames[room?.gameId ?? gameId];
  return <Page maxWidth={700}>
    <Back label="Início"/>
    <Tag label="JOGAR ONLINE"/>
    <Txt variant="display">{session && room ? game.title : 'Jogos online'}</Txt>
    {!room?.started && <Txt variant="muted">Crie uma sala e envie o convite ao grupo. Cada pessoa joga no próprio celular.</Txt>}
    {ready && !session && !invitedCode && <Panel>
      <Txt variant="heading">Sala local por Wi-Fi</Txt>
      <Txt variant="muted">Instale o CAOS Wi-Fi no Android anfitrião. Os demais celulares entram pelo QR Code usando a mesma rede.</Txt>
      <Button label="Baixar app para criar sala local" kind="secondary"
        onPress={() => void Linking.openURL(localApk).catch(() => setError('Não foi possível abrir o download.'))}/>
    </Panel>}
    {!ready ? <Txt variant="muted">Restaurando sessão…</Txt> : !session ? <Panel>
      <Field label="Seu nome" value={name} onChangeText={setName} maxLength={24}/>
      <Txt variant="small">Escolha um jogo</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {(Object.keys(onlineGames) as OnlineGameId[]).map(id =>
          <Button key={id} label={onlineGames[id].title} kind={gameId === id ? 'primary' : 'secondary'}
            compact onPress={() => setGameId(id)} disabled={pending}/>)}
      </View>
      <Txt variant="small">{game.minPlayers} a 10 jogadores · Número de rodadas</Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[3, 5, 8].map(count => <Button key={count} label={String(count)} compact
          kind={count === rounds ? 'primary' : 'secondary'} onPress={() => setRounds(count)} disabled={pending}/>)}
      </View>
      <Button label="Criar sala online" onPress={() => void perform('create')} disabled={pending || !name.trim()}/>
      <Field label="Código da sala" value={code} maxLength={6} autoCapitalize="characters"
        onChangeText={value => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}/>
      <Button label="Entrar na sala online" kind="secondary" onPress={() => void perform('join')} disabled={pending || code.length !== 6 || !name.trim()}/>
    </Panel> : <>
      {!room?.started && <Panel>
        <Txt variant="label">CÓDIGO DA SALA</Txt>
        <Txt variant="heading" color="#3DE7CC">{session.code}</Txt>
        <Button label={copied ? 'Código copiado' : 'Copiar código'} kind="secondary" compact onPress={() => {
          void Clipboard.setStringAsync(session.code).then(setCopied).catch(() => setError('Você pode copiar o código exibido na sala.'));
        }} style={{ alignSelf: 'flex-start' }}/>
        {invite && <Button label={inviteCopied ? 'Convite copiado' : 'Copiar convite'} kind="secondary" compact
          onPress={() => void Clipboard.setStringAsync(invite).then(setInviteCopied).catch(() => setError('Compartilhe o código exibido na sala.'))}
          style={{ alignSelf: 'flex-start' }}/>}
        {room?.players.map(player => <View key={player.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <Avatar index={player.avatar} size={30}/><Txt>{player.name}</Txt>
        </View>)}
        {room && (room.players.length < game.minPlayers ? <Txt variant="muted">Aguardando jogadores ({room.players.length}/{game.minPlayers}).</Txt>
          : room.host ? <Button label={'Começar ' + game.title} disabled={pending} onPress={() => void perform('start')}/>
            : <Txt variant="muted">Aguardando o anfitrião começar.</Txt>)}
        {!room && !error && <Txt variant="muted">Consultando a sala…</Txt>}
      </Panel>}
      {room && view && <Panel>
        <Tag label={room.finished ? 'RESULTADO FINAL' : 'RODADA ' + room.round}/>
        <Txt variant="heading">{view.title}</Txt>
        {view.description && <Txt variant="muted">{view.description}</Txt>}
        {view.secret && <Panel>
          <Txt variant="label" color="#3DE7CC">SÓ VOCÊ VÊ</Txt>
          <Txt variant="heading">{view.secret}</Txt>
        </Panel>}
        {seconds !== null && <Txt variant={room.phase === 'countdown' ? 'display' : 'small'}>{seconds} s</Txt>}
        {view.notes?.map(note => <Txt key={note} variant="muted">{note}</Txt>)}
        {view.entries?.map(entry => <View key={entry.playerId ?? entry.label} style={{ gap: 2 }}><Txt variant="small">{entry.label}</Txt><Txt>{entry.value}</Txt></View>)}
        {view.messages && <Panel>
          <Txt variant="label">CHAT DA RODADA</Txt>
          {!view.messages.length ? <Txt variant="muted">Nenhuma mensagem ainda.</Txt> : <ScrollView
            style={{ maxHeight: 210 }} contentContainerStyle={{ gap: 8 }}
            ref={chatScroll} onContentSizeChange={() => chatScroll.current?.scrollToEnd({ animated: false })}>
            {view.messages.map(message => <View key={message.id} style={{ gap: 2 }}>
              <Txt variant="small">{message.name}</Txt>
              <Txt>{message.text}</Txt>
            </View>)}
          </ScrollView>}
        </Panel>}
        {view.actions?.map(action => {
          if (action.kind === 'text') return <View key={action.id} style={{ gap: 9 }}>
            <Field label={action.id === 'chat' ? 'Sua mensagem' : 'Sua resposta'} value={answer}
              placeholder={action.placeholder} onChangeText={setAnswer} maxLength={action.maxLength ?? 80}/>
            <Button label={action.label} disabled={pending || seconds === 0 || !answer.trim()} onPress={() => void perform('play', action.id, answer)}/>
          </View>;
          if (action.kind === 'choice') return <View key={action.id} style={{ gap: 8 }}>
            {action.options?.map(option => <Button key={option.value} label={option.label} disabled={pending} kind="secondary" onPress={() => void perform('play', action.id, option.value)}/>)}
          </View>;
          return action.id !== 'next' || room.host ? <Button key={action.id} label={action.label} disabled={pending} onPress={() => void perform('play', action.id)}/>
            : <Txt key={action.id} variant="muted">Aguardando o anfitrião avançar.</Txt>;
        })}
      </Panel>}
      <Button label="Sair da sala online" kind="ghost" disabled={pending} onPress={() => void exit()} style={{ alignSelf: 'flex-start' }}/>
    </>}
    {error && <Toast message={error} warning/>}
  </Page>;
}
