import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { ArrowRight, Check, Clock3, Eye, Flag, ListOrdered, RotateCcw, Save, Share2, Trophy, Unplug, Volume2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, Share, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { GameArt, gamePalette } from '../components/Art';
import { DrawingBoard } from '../components/DrawingBoard';
import { Avatar, Back, Button, Field, Page, Panel, Tag, Toast, Txt } from '../components/ui';
import type { ImpostorState } from '../games/impostor';
import { ImpostorRound } from './ImpostorRound';
import type { Drawing, GameAction, GamePlayer, GameView, ViewAction } from '../games/core';
import { musicAudioSources } from '../games/music-quiz/audio';
import { gameRegistry } from '../games/registry';
import type { Match } from '../services/contracts';
import { currentScores, localSync, useLocal } from '../stores/local';
import { colors, fonts } from '../theme';
import { gameNames } from './Catalog';

const tickAudio: number = require('../../assets/audio/tick.wav');
const tapAudio: number = require('../../assets/audio/tap.wav');
const winAudio: number = require('../../assets/audio/win.wav');
const blank: Drawing = { strokes: [] };

function useFeedback() {
  const preferences = useLocal(state => state.preferences);
  const tap = useAudioPlayer(tapAudio);
  const tick = useAudioPlayer(tickAudio);
  const win = useAudioPlayer(winAudio);
  function feedback(kind: 'tap' | 'tick' | 'win') {
    const sound = kind === 'tick' ? tick : kind === 'win' ? win : tap;
    if (preferences.sound) {
      try { void sound.seekTo(0).then(() => sound.play()).catch(() => undefined); }
      catch { /* audio services can be unavailable */ }
    }
    if (preferences.haptics && Platform.OS !== 'web' && kind !== 'tick') {
      void (kind === 'win' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync()).catch(() => undefined);
    }
  }
  return feedback;
}

function useMotionPreference() {
  const app = useLocal(state => state.preferences.reducedMotion);
  const [system, setSystem] = useState(false);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setSystem(value); }).catch(() => undefined);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystem);
    return () => { mounted = false; listener.remove(); };
  }, []);
  return app || system ? ReduceMotion.Always : ReduceMotion.System;
}

function ActionForm({ action, onSubmit }: { action: ViewAction; onSubmit: (action: Pick<GameAction, 'id' | 'value'>) => boolean }) {
  const [text, setText] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [drawing, setDrawing] = useState<Drawing>(blank);
  const [error, setError] = useState(false);
  function submit(value?: GameAction['value'], id = action.id) {
    const success = onSubmit({ id, value });
    setError(!success);
    if (success) { setText(''); setFields({}); setDrawing(blank); }
  }
  return <View style={{ gap: 10 }}>
    {action.kind === 'button' && <Button label={action.label} onPress={() => submit()} style={{ alignSelf: 'flex-start' }}/>}
    {action.kind === 'choice' && <View style={{ gap: 8 }}>
      <Txt variant="small" color={colors.text}>{action.label}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
        {action.options?.map(option => <Button key={option.value} kind="secondary" label={option.label} onPress={() => submit(option.value)}/>)}
      </View>
    </View>}
    {action.kind === 'text' && <>
      <Field label={action.label} placeholder={action.placeholder ?? 'Escreva aqui'} value={text} onChangeText={setText}
        maxLength={500} onSubmitEditing={() => { if (text.trim()) submit(text); }}/>
      <Button label={action.label} onPress={() => submit(text)} disabled={!text.trim()} style={{ alignSelf: 'flex-start' }}/>
    </>}
    {action.kind === 'fields' && <>
      {action.fields?.map(field => <Field key={field.id} label={field.label} placeholder={field.placeholder ?? 'Escreva aqui'}
        value={fields[field.id] ?? ''} onChangeText={value => setFields(previous => ({ ...previous, [field.id]: value }))}/>)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label={action.label} onPress={() => submit(fields)}/>
        {action.secondary && <Button label={action.secondary.label} kind="danger" onPress={() => submit(fields, action.secondary?.id)}/>}
      </View>
    </>}
    {action.kind === 'drawing' && <>
      <DrawingBoard drawing={drawing} onChange={setDrawing}/>
      <Button label={action.label} onPress={() => submit(drawing)} style={{ alignSelf: 'flex-start' }} disabled={!drawing.strokes.length}/>
    </>}
    {error && <Txt variant="small" color={colors.error}>Essa ação não foi aceita. Confira os dados e tente novamente.</Txt>}
  </View>;
}

function MusicExcerpt({ audioKey }: { audioKey: string }) {
  const player = useAudioPlayer(musicAudioSources[audioKey] ?? null);
  const status = useAudioPlayerStatus(player);
  if (!musicAudioSources[audioKey]) return null;
  return <Button label={status.playing ? 'Pausar trecho' : 'Ouvir trecho'} icon={Volume2} kind="secondary" onPress={() => {
    if (status.playing) player.pause();
    else if (status.didJustFinish) void player.seekTo(0).then(() => player.play());
    else player.play();
  }} style={{ alignSelf: 'flex-start' }}/>;
}

function Projection({ view, players, onSubmit }: {
  view: GameView; players: GamePlayer[]; onSubmit: (action: Pick<GameAction, 'id' | 'value'>) => boolean;
}) {
  const [limit, setLimit] = useState(10);
  const [shareMessage, setShareMessage] = useState('');
  const reduce = useMotionPreference();
  const entries = view.entries ?? [];
  async function share(text: string) {
    try {
      if (Platform.OS === 'web') {
        setShareMessage(await Clipboard.setStringAsync(text) ? 'Texto copiado.' : 'Não foi possível copiar o resultado.');
      } else {
        await Share.share({ message: text, title: 'Resultado do CAOS' });
      }
    } catch {
      setShareMessage('O compartilhamento está indisponível.');
    }
  }
  return <Animated.View entering={FadeInUp.duration(280).reduceMotion(reduce)}>
    <Panel>
      {view.result && <Tag label="RESULTADOS DA RODADA" color={colors.gold}/>}
      <Txt variant="heading">{view.title}</Txt>
      {view.description && <Txt variant="muted">{view.description}</Txt>}
      {view.secret && <View style={{ padding: 15, backgroundColor: '#14352C', borderWidth: 1, borderColor: '#366C5C', borderRadius: 9, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Eye size={16} color={colors.primary}/><Txt variant="label" color={colors.primary}>SÓ VOCÊ VÊ</Txt></View>
        <Txt style={{ fontFamily: fonts.medium, fontSize: 19, lineHeight: 28 }}>{view.secret}</Txt>
      </View>}
      {view.notes?.map((note, index) => <Txt key={index} variant="muted">{note}</Txt>)}
      {view.drawing && <DrawingBoard drawing={view.drawing} readOnly/>}
      {view.audioKey && <MusicExcerpt key={view.audioKey} audioKey={view.audioKey}/>}
      {entries.slice(0, limit).map((entry, index) => {
        const player = players.find(player => player.id === entry.playerId);
        return <View key={index} style={{ padding: 11, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: colors.header, gap: 9 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
            {player && <Avatar index={player.avatar} size={32}/>}
            <View style={{ flex: 1 }}><Txt variant="small" color={colors.primary}>{entry.label}</Txt>{!!entry.value && <Txt>{entry.value}</Txt>}</View>
          </View>
          {entry.drawing && <DrawingBoard drawing={entry.drawing} readOnly/>}
        </View>;
      })}
      {limit < entries.length && <Button label="Mostrar mais" kind="secondary" onPress={() => setLimit(value => value + 10)}/>}
      {view.actions?.map((action, index) => <ActionForm key={`${action.id}:${index}`} action={action} onSubmit={onSubmit}/>)}
      {view.shareText && <View style={{ gap: 7 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label={Platform.OS === 'web' ? 'Copiar resultado' : 'Compartilhar'} icon={Share2} kind="secondary" onPress={() => void share(view.shareText ?? '')}/>
          <Button label="Salvar no histórico" icon={Save} kind="secondary" onPress={() => {
            if (useLocal.getState().saveStory(view.shareText ?? '')) setShareMessage('Resultado salvo.');
          }}/>
        </View>
        {!!shareMessage && <Toast message={shareMessage}/>}
      </View>}
    </Panel>
  </Animated.View>;
}

function Players({ players, activeId, switchTo }: { players: GamePlayer[]; activeId: string; switchTo: (id: string) => void }) {
  return <Panel style={{ gap: 8 }}>
    <Txt variant="label">PERSPECTIVA DO JOGADOR</Txt>
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {players.map(player => <Pressable key={player.id} accessibilityRole="button" accessibilityLabel={`Jogar como ${player.name}`}
        accessibilityState={{ selected: player.id === activeId }} onPress={() => switchTo(player.id)}
        style={{ borderWidth: 1, borderColor: player.id === activeId ? '#427664' : colors.border, backgroundColor: player.id === activeId ? '#1A352B' : colors.header,
          borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Avatar index={player.avatar} size={25}/><Txt variant="small" color={player.id === activeId ? colors.primary : colors.text}>{player.name}</Txt>
      </Pressable>)}
    </View>
  </Panel>;
}

function ScoreList({ match, podium = false }: { match: Match; podium?: boolean }) {
  const scores = currentScores(match);
  const order = [...match.state.players].sort((a, b) => scores[b.id] - scores[a.id] || a.name.localeCompare(b.name, 'pt-BR'));
  const compete = match.lineup.some(id => !gameRegistry[id].cooperative);
  if (!compete) return <Txt variant="muted">Partida em grupo concluída. Este modo registra a participação de cada pessoa.</Txt>;
  const top = order.slice(0, Math.min(3, order.length));
  return <View style={{ gap: 8 }}>
    {podium && <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
      {top.map((player, index) => {
        const winning = scores[player.id] === scores[order[0].id];
        const rank = order.findIndex(candidate => scores[candidate.id] === scores[player.id]) + 1;
        return <View key={player.id} style={{ flex: 1, minWidth: 104, minHeight: winning ? 120 : 107, alignSelf: 'flex-end', padding: 11,
          justifyContent: 'center', alignItems: 'center', gap: 4, borderRadius: 10, borderWidth: 1, borderColor: winning ? '#7B663B' : colors.border, backgroundColor: '#24271D' }}>
          {winning ? <Trophy size={19} color={colors.gold}/> : <Txt variant="small">{rank}º</Txt>}
          <Avatar index={player.avatar} size={index === 0 ? 40 : 34}/>
          <Txt variant="small" color={colors.text}>{player.name}</Txt>
        </View>;
      })}
    </View>}
    {order.map(player => {
      const rank = order.findIndex(candidate => scores[candidate.id] === scores[player.id]) + 1;
      return <View key={player.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.header }}>
        <Txt variant="small" color={rank === 1 ? colors.gold : colors.muted} style={{ minWidth: 23 }}>{rank}º</Txt>
        <Avatar index={player.avatar} size={32}/>
        <Txt style={{ flex: 1 }}>{player.name}</Txt>
        <Txt variant="small" color={colors.primary}>{scores[player.id]} pts</Txt>
      </View>;
    })}
  </View>;
}

function NoMatch() {
  const router = useRouter();
  return <Page maxWidth={720}><Back/><Panel><Txt variant="heading">Nenhuma partida em andamento</Txt><Button label="Abrir lobby" onPress={() => router.replace('/lobby')}/></Panel></Page>;
}

export function PlayScreen() {
  const router = useRouter();
  const match = useLocal(state => state.match);
  const room = useLocal(state => state.room);
  const activeId = useLocal(state => state.activeId);
  const submit = useLocal(state => state.submit);
  const tick = useLocal(state => state.tick);
  const switchPlayer = useLocal(state => state.switchPlayer);
  const coverOnePhone = useLocal(state => state.coverOnePhone);
  const showOnePhone = useLocal(state => state.showOnePhone);
  const returnToLobby = useLocal(state => state.returnToLobby);
  const [now, setNow] = useState(Date.now);
  const [localCovered, setCovered] = useState(false);
  const [openedOnePhone, setOpenedOnePhone] = useState(false);
  const covered = match?.onePhone ? !openedOnePhone || match.handoffAt !== undefined : localCovered;
  const [end, setEnd] = useState(false);
  const feedback = useFeedback();
  const reduce = useMotionPreference();
  const countdown = match ? Math.max(0, Math.ceil((match.startedAt - now) / 1000)) : 0;
  const remaining = match?.deadline === null || !match?.deadline ? null : Math.max(0, Math.ceil((match.deadline - now) / 1000));

  useEffect(() => {
    if (!match || match.state.complete) return;
    const update = () => { const current = Date.now(); setNow(current); tick(current); };
    update();
    const timeout = setInterval(update, 200);
    return () => clearInterval(timeout);
  }, [match?.id, match?.startedAt, match?.state.complete, tick]);
  useEffect(() => {
    if (match?.onePhone && !match.state.complete) coverOnePhone();
  }, [match?.id, match?.onePhone, coverOnePhone]);
  useEffect(() => { if (countdown > 0) feedback('tick'); }, [countdown]);

  if (!match || !room) return <NoMatch/>;
  const active = room.players.find(player => player.id === activeId);
  const player = match.state.players.find(player => player.id === activeId);
  const title = gameNames[match.gameId];
  const backRoute = match.onePhone ? { pathname: '/local', params: { game: match.gameId } } as const : '/lobby';
  const accent = gamePalette(match.gameId)[1];
  const view = !covered && player && active?.connected && !countdown ? localSync.view(match, activeId) : null;

  function pickPlayer(id: string) {
    if (id === activeId) return;
    if (match?.onePhone) coverOnePhone(id);
    else { setCovered(true); switchPlayer(id); }
    feedback('tap');
  }

  function passPhone() {
    const currentMatch = useLocal.getState().match;
    if (!currentMatch) return;
    const players = currentMatch.state.players;
    const current = players.findIndex(candidate => candidate.id === activeId);
    const others = [...players.slice(current + 1), ...players.slice(0, current)];
    const next = others.find(candidate => localSync.view(currentMatch, candidate.id).actions?.length) ?? others[0];
    if (next) pickPlayer(next.id);
  }

  function act(action: Pick<GameAction, 'id' | 'value'>) {
    const accepted = submit(action);
    if (!accepted) return false;
    feedback('tap');
    return true;
  }

  return <Page maxWidth={920}>
    <Back label={match.onePhone ? 'Configurar jogo' : 'Lobby'} onPress={() => router.replace(backRoute)}/>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
      <View style={{ gap: 5, flexShrink: 1 }}>
        <Tag color={accent} label={match.lineup.length > 1 ? `JOGO ${match.index + 1} DE ${match.lineup.length}` : 'PARTIDA LOCAL'}/>
        <Txt variant="display">{title}</Txt>
        <Txt variant="muted">Rodada {match.state.round} · {room.name}</Txt>
      </View>
      {remaining !== null && !covered && countdown === 0 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 10, borderRadius: 8 }}>
        <Clock3 size={18} color={remaining < 10 ? colors.coral : accent}/><Txt variant="small" color={remaining < 10 ? colors.coral : colors.text}>{remaining}s</Txt>
      </View>}
    </View>
    {countdown > 0 ? <Panel style={{ padding: 0, alignItems: 'center', overflow: 'hidden' }}>
      <View style={{ height: 130, width: '100%' }}><GameArt id={match.gameId}/></View>
      <Animated.View key={countdown} entering={FadeInDown.duration(240).reduceMotion(reduce)} style={{ alignItems: 'center', paddingBottom: 24, gap: 9 }}>
        <Txt variant="label" color={accent}>PREPARE-SE</Txt>
        <Txt style={{ fontFamily: fonts.heading, fontSize: 78, lineHeight: 86 }} color={accent}>{countdown}</Txt>
      </Animated.View>
    </Panel> : match.gameId === 'impostor' ? <ImpostorRound key={match.id + ':' + match.state.round}
      state={match.state as ImpostorState} finish={() => {
        if (match.lineup.length > 1) router.push('/results');
        else { returnToLobby(); router.replace(backRoute); }
      }}/> : <>
      <Players players={match.state.players} activeId={activeId} switchTo={pickPlayer}/>
      {!active?.connected || !player ? <Panel>
        <Txt variant="heading">Perspectiva desconectada</Txt>
        <Button label="Reconectar" icon={Unplug} onPress={() => router.push('/connection')} style={{ alignSelf: 'flex-start' }}/>
      </Panel> : covered ? <Panel>
        <Txt variant="heading">Agora é {player.name}</Txt>
        <Txt variant="muted">Passe o dispositivo. Revele a tela quando essa pessoa estiver pronta.</Txt>
        <Button label="Mostrar minha tela" icon={Eye} onPress={match.onePhone ? () => { showOnePhone(); setOpenedOnePhone(true); } : () => setCovered(false)} style={{ alignSelf: 'flex-start' }}/>
      </Panel> : view && <Projection key={`${match.id}:${match.gameId}:${match.state.round}:${match.state.phase}:${activeId}`} view={view} players={match.state.players} onSubmit={act}/>}
      {match.onePhone && !covered && !match.state.complete && <Button label="Passar celular" kind="secondary" icon={ArrowRight}
        onPress={passPhone} style={{ alignSelf: 'flex-start' }}/>}
      {match.state.complete && <Button label="Ver placar da partida" icon={ListOrdered} onPress={() => { feedback('win'); router.push('/results'); }} style={{ alignSelf: 'flex-start' }}/>}
      {!match.state.complete && activeId === room.hostId && <Button label={end ? 'Confirmar encerramento' : 'Encerrar partida'} kind={end ? 'danger' : 'ghost'} icon={Flag} compact
        onPress={() => { if (!end) { setEnd(true); return; } returnToLobby(); router.replace('/lobby'); }} style={{ alignSelf: 'flex-start' }}/>}
    </>}
  </Page>;
}

const celebrationColors = [colors.primary, colors.gold, colors.coral, colors.success, colors.blue];

function Celebration({ reduce }: { reduce: ReduceMotion }) {
  if (reduce === ReduceMotion.Always) return null;
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ position: 'absolute', top: 6, right: 6, width: 140, height: 107, overflow: 'hidden' }}>
    {Array.from({ length: 19 }, (_, index) => <Animated.View key={index}
      entering={FadeInDown.duration(430).delay(index * 23).reduceMotion(reduce)}
      style={{
        position: 'absolute', top: 10 + index * 17 % 80, left: 31 + index * 37 % 97,
        width: index % 3 ? 4 : 7, height: index % 3 ? 8 : 7,
        backgroundColor: celebrationColors[index % celebrationColors.length], borderRadius: index % 3 ? 1 : 4,
        transform: [{ rotate: `${index * 47 % 180}deg` }],
      }}/>)}
  </View>;
}

export function ResultsScreen() {
  const router = useRouter();
  const match = useLocal(state => state.match);
  const nextGame = useLocal(state => state.nextGame);
  const returnToLobby = useLocal(state => state.returnToLobby);
  const reduce = useMotionPreference();
  if (!match) return <NoMatch/>;
  if (!match.state.complete) return <Page maxWidth={750}><Back label="Partida" onPress={() => router.replace('/play')}/><Panel><Txt variant="heading">Placar atual</Txt><ScoreList match={match}/></Panel></Page>;
  const last = match.index === match.lineup.length - 1;
  return <Page maxWidth={750}>
    <Back label="Resultado da rodada" onPress={() => router.replace('/play')}/>
    <Animated.View entering={FadeInUp.duration(350).reduceMotion(reduce)}>
      <Panel>
        {last && match.lineup.some(id => !gameRegistry[id].cooperative) && <Celebration reduce={reduce}/>}
        <View style={{ alignItems: 'flex-start', gap: 8 }}>
          <Trophy color={colors.gold} size={32}/>
          <Txt variant="display">{last ? 'Placar final' : 'Placar da partida'}</Txt>
          <Txt variant="muted">{gameNames[match.gameId]} · {last ? 'Partida concluída' : `Jogo ${match.index + 1} de ${match.lineup.length}`}</Txt>
        </View>
        <ScoreList match={match} podium={last}/>
        {last ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button label="Voltar ao lobby" icon={RotateCcw} onPress={() => { returnToLobby(); router.replace('/lobby'); }}/>
          <Button label="Histórico" kind="secondary" icon={Check} onPress={() => router.push('/history')}/>
        </View> : <Button label="Próximo jogo" icon={ArrowRight} onPress={() => { if (nextGame()) router.replace('/play'); }}/>}
      </Panel>
    </Animated.View>
  </Page>;
}
