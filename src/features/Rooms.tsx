import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Check, CircleHelp, ClipboardCopy, Crown, DoorOpen, Gamepad2, Play, Plus, Settings2, Unplug, UsersRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { GameArt, gamePalette } from '../components/Art';
import { Avatar, Back, Button, Field, Page, Panel, Select, Sheet, Tag, Toast, Txt } from '../components/ui';
import type { GameId } from '../games/core';
import { gameRegistry, games, isGameId } from '../games/registry';
import type { MatchMode, Room } from '../services/contracts';
import { contentService } from '../services/mock';
import { useLocal } from '../stores/local';
import { colors, fonts } from '../theme';
import { gameNames } from './Catalog';

const modes = [
  { value: 'classico', label: 'Clássico' },
  { value: 'maratona', label: 'Maratona' },
  { value: 'aleatorio', label: 'Aleatório' },
  { value: 'personalizado', label: 'Personalizado' },
];

const modeDescriptions: Record<MatchMode, string> = {
  classico: 'Joguem o minijogo escolhido.',
  maratona: 'Até quatro jogos compatíveis em sequência, com placar normalizado.',
  aleatorio: 'O CAOS sorteia um jogo compatível com o tamanho da sala.',
  personalizado: 'Escolha a ordem dos jogos antes de começar.',
};

function LocalNotice() {
  return <View style={{ gap: 9, flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, backgroundColor: '#192C26', borderWidth: 1, borderColor: '#345449' }}>
    <CircleHelp size={17} color={colors.primary}/>
    <Txt variant="small" style={{ flex: 1 }}>Sala simulada neste dispositivo. O código recupera a sala local.</Txt>
  </View>;
}

function RoomRequired() {
  const router = useRouter();
  return <Page maxWidth={700}><Back/><Panel>
    <Txt variant="heading">Nenhuma sala aberta</Txt>
    <Txt variant="muted">Crie uma sala para escolher o jogo e adicionar jogadores.</Txt>
    <Button label="Criar sala" icon={Plus} onPress={() => router.replace('/create')} style={{ alignSelf: 'flex-start' }}/>
  </Panel></Page>;
}

export function CreateRoomScreen() {
  const router = useRouter();
  const { game } = useLocalSearchParams<{ game?: string }>();
  const [id, setId] = useState<GameId>(isGameId(game) ? game : 'impostor');
  const [name, setName] = useState('');
  const [replace, setReplace] = useState(false);
  const create = useLocal(state => state.createRoom);
  const current = useLocal(state => state.room);
  function submit() {
    if (current && !replace) { setReplace(true); return; }
    create(name, id);
    router.replace('/lobby');
  }
  return <Page maxWidth={680}>
    <Back/>
    <View style={{ gap: 6 }}><Txt variant="display">Crie sua sala</Txt><Txt variant="muted">Dê um nome para o grupo e escolha o primeiro jogo.</Txt></View>
    <Panel>
      <Field label="Nome da sala" placeholder="Sala da galera" value={name} onChangeText={setName} maxLength={32}/>
      <Select label="Primeiro jogo" values={games.map(game => ({ label: gameNames[game.id], value: game.id }))} value={id}
        onChange={game => { if (isGameId(game)) setId(game); }}/>
      <LocalNotice/>
      {replace && <Txt color={colors.gold} variant="small">Criar outra sala encerra a sala local atual.</Txt>}
      <Button label={replace ? 'Criar outra sala' : 'Criar sala'} icon={Plus} onPress={submit}/>
      {current && <Button label="Abrir a sala atual" kind="ghost" onPress={() => router.replace('/lobby')}/>}
    </Panel>
  </Page>;
}

export function JoinRoomScreen() {
  const router = useRouter();
  const room = useLocal(state => state.room);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const join = () => {
    if (code.length !== 6) { setError('Informe os seis caracteres do código.'); return; }
    if (room?.code !== code) { setError('Esse código não corresponde a uma sala neste dispositivo.'); return; }
    router.replace(room.players.some(p => p.id === useLocal.getState().activeId && p.connected) ? '/lobby' : '/connection');
  };
  return <Page maxWidth={610}>
    <Back/><View style={{ gap: 6 }}><Txt variant="display">Entre na sala</Txt><Txt variant="muted">Digite o código de seis caracteres.</Txt></View>
    <Panel>
      <Field label="Código da sala" value={code} onChangeText={value => { setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)); setError(''); }}
        maxLength={6} placeholder="Ex. ABC123" autoCapitalize="characters" autoCorrect={false} onSubmitEditing={join}
        style={{ fontFamily: fonts.heading, letterSpacing: 4 }}/>
      {error && <Txt color={colors.error} variant="small">{error}</Txt>}
      <LocalNotice/>
      <Button label="Entrar na sala" icon={DoorOpen} onPress={join}/>
    </Panel>
  </Page>;
}

async function copy(value: string) {
  try { return await Clipboard.setStringAsync(value); }
  catch { return false; }
}

export function LobbyScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const room = useLocal(state => state.room);
  const activeId = useLocal(state => state.activeId);
  const match = useLocal(state => state.match);
  const addPlayer = useLocal(state => state.addLocalPlayer);
  const fill = useLocal(state => state.addSimulatedPlayers);
  const switchPlayer = useLocal(state => state.switchPlayer);
  const toggleReady = useLocal(state => state.toggleReady);
  const changeHost = useLocal(state => state.changeHost);
  const removePlayer = useLocal(state => state.removePlayer);
  const leaveRoom = useLocal(state => state.leaveRoom);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [manage, setManage] = useState<string | null>(null);
  if (!room) return <RoomRequired/>;
  const { gameId, players, hostId, code, settings } = room;
  const game = gameRegistry[gameId];
  const accent = gamePalette(gameId)[1];
  const host = hostId === activeId;
  const connected = players.filter(player => player.connected);
  const active = players.find(player => player.id === activeId);
  const minimum = settings.mode === 'personalizado' ? Math.max(2, ...settings.sequence.map(id => gameRegistry[id].minPlayers)) : settings.mode === 'classico' ? game.minPlayers : 2;
  const canStart = host && connected.length >= minimum && connected.every(player => player.ready) && (settings.mode !== 'personalizado' || settings.sequence.length > 0);
  const wide = width >= 870;
  return <Page>
    <Back label="Início" onPress={() => router.push('/')}/>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
      <View style={{ gap: 5 }}>
        <Tag label="LOBBY LOCAL"/>
        <Txt variant="display">{room.name}</Txt>
        <Txt variant="muted">Jogando como {active?.name ?? 'visitante'}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
        <Button label={copied ? 'Código copiado' : code} icon={copied ? Check : ClipboardCopy} kind="secondary" onPress={() => { void copy(code).then(setCopied); }}/>
        <Button label="Configurar sala" kind="secondary" icon={Settings2} onPress={() => router.push('/room-settings')}/>
      </View>
    </View>
    {copied === false && <Toast warning message="A cópia falhou. O código aparece no topo do lobby."/>}
    <View style={{ flexDirection: wide ? 'row' : 'column', gap: 17, alignItems: wide ? 'flex-start' : 'stretch' }}>
      <Panel style={wide && { flex: 1.12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <Txt variant="heading">Jogadores</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><UsersRound size={17} color={colors.primary}/><Txt variant="small">{players.length}/10</Txt></View>
        </View>
        <Txt variant="muted">Toque em um jogador para assumir sua perspectiva.</Txt>
        {players.map(player => <View key={player.id} style={{ gap: 8 }}>
          <View style={{ borderWidth: 1, borderColor: player.id === activeId ? '#3E7565' : colors.border, backgroundColor: colors.header, borderRadius: 9, minHeight: 57, padding: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Jogar como ${player.name}`}
              onPress={() => { switchPlayer(player.id); setManage(null); }}
              style={{ flex: 1, gap: 8, flexDirection: 'row', alignItems: 'center' }}>
              <Avatar index={player.avatar} size={34}/>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                  <Txt style={{ fontFamily: fonts.bold, fontSize: 14 }}>{player.name}</Txt>
                  {player.id === hostId && <Crown size={14} color={colors.gold}/>}
                </View>
                {player.id === activeId && <Txt variant="small" color={colors.primary}>Você está jogando aqui</Txt>}
              </View>
            </Pressable>
            <Button label={player.connected ? (player.ready ? 'Pronto' : 'Preparando') : 'Offline'}
              kind={player.ready && player.connected ? 'ghost' : 'secondary'} compact
              onPress={() => toggleReady(player.id)} disabled={!player.connected || (!host && player.id !== activeId) || !!match}/>
            {host && player.id !== hostId && !match && <Pressable accessibilityRole="button" accessibilityLabel={`Gerenciar ${player.name}`}
              onPress={() => setManage(manage === player.id ? null : player.id)}
              style={{ padding: 8 }}><Settings2 size={16} color={colors.muted}/></Pressable>}
          </View>
          {host && manage === player.id && <Sheet title={player.name} onClose={() => setManage(null)}>
            <Button label="Transferir liderança" kind="secondary" icon={Crown} disabled={!player.connected} onPress={() => { changeHost(player.id); setManage(null); }}/>
            <Button label="Remover jogador" kind="danger" onPress={() => { removePlayer(player.id); setManage(null); }}/>
          </Sheet>}
        </View>)}
        {host && !match && <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button label="Adicionar jogador" icon={Plus} compact kind="secondary" disabled={players.length >= 10} onPress={addPlayer}/>
          <Button label="Preencher para testar" icon={UsersRound} compact kind="secondary" onPress={fill}/>
        </View>}
      </Panel>
      <View style={{ flex: wide ? 1 : undefined, gap: 13 }}>
        <Panel style={{ padding: 0, overflow: 'hidden' }}>
          <View style={{ height: 146 }}><GameArt id={match?.gameId ?? gameId}/></View>
          <View style={{ padding: 18, gap: 10 }}>
            <Tag label={(modes.find(mode => mode.value === settings.mode)?.label ?? 'Clássico').toUpperCase()} color={accent}/>
            <Txt variant="heading">{gameNames[match?.gameId ?? gameId]}</Txt>
            <Txt variant="muted">{settings.rounds} {settings.rounds === 1 ? 'rodada' : 'rodadas'} · {settings.seconds}s por fase com cronômetro</Txt>
            {match ? <Button label="Continuar partida" icon={Play} disabled={!active?.connected} onPress={() => router.push('/play')}/>
              : <Button label="Iniciar partida" icon={Play} disabled={!canStart} onPress={() => router.push('/tutorial')}/>}
            {!match && !canStart && <Txt variant="small">{!host ? 'O anfitrião inicia a partida.' : connected.length < minimum ? `São necessários pelo menos ${minimum} jogadores.` : settings.mode === 'personalizado' && !settings.sequence.length ? 'Escolha pelo menos um jogo na sequência.' : 'Marque os jogadores conectados como prontos.'}</Txt>}
            {!match && host && <Button label="Trocar jogo" kind="ghost" icon={Gamepad2} onPress={() => router.push('/select-game')}/>}
          </View>
        </Panel>
        <LocalNotice/>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
          <Button label={confirmLeave ? 'Confirmar saída' : 'Sair da sala'} kind={confirmLeave ? 'danger' : 'ghost'} compact icon={DoorOpen}
            onPress={() => { if (confirmLeave) { leaveRoom(); router.replace('/'); } else setConfirmLeave(true); }}/>
          <Button label="Conexão" kind="ghost" compact icon={Unplug} onPress={() => router.push('/connection')}/>
        </View>
      </View>
    </View>
  </Page>;
}

export function SelectGameScreen() {
  const router = useRouter();
  const room = useLocal(state => state.room);
  const activeId = useLocal(state => state.activeId);
  const changeGame = useLocal(state => state.changeGame);
  const match = useLocal(state => state.match);
  if (!room) return <RoomRequired/>;
  return <Page maxWidth={760}>
    <Back label="Lobby" onPress={() => router.replace('/lobby')}/>
    <Txt variant="display">Seleção de jogo</Txt>
    <Panel>
      {games.map(game => <Pressable key={game.id} accessibilityRole="button" accessibilityState={{ selected: game.id === room.gameId }}
        disabled={!!match || room.hostId !== activeId}
        onPress={() => { changeGame(game.id); router.replace('/lobby'); }}
        style={{ backgroundColor: game.id === room.gameId ? '#18332A' : colors.header, borderRadius: 8, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 10, flexDirection: 'row', alignItems: 'center' }}>
        <Gamepad2 size={19} color={gamePalette(game.id)[1]}/>
        <Txt style={{ flex: 1 }}>{gameNames[game.id]}</Txt>
        <Txt variant="small">{game.minPlayers}–10</Txt>
        {game.id === room.gameId ? <Check size={18} color={colors.primary}/> : <ArrowRight size={16} color={colors.muted}/>}
      </Pressable>)}
    </Panel>
  </Page>;
}

function SettingsForm({ room }: { room: Room }) {
  const { settings, gameId } = room;
  const [custom, setCustom] = useState(settings.customContent.join('\n'));
  const update = useLocal(state => state.updateSettings);
  const game = gameRegistry[gameId];
  function toggleSequence(id: GameId) {
    const sequence = settings.sequence.includes(id) ? settings.sequence.filter(item => item !== id) : [...settings.sequence, id];
    update({ sequence });
  }
  return <>
    <Panel>
      <Select label="Modo da partida" values={modes} value={settings.mode} onChange={value => update({ mode: value as MatchMode })}/>
      <Txt variant="muted">{modeDescriptions[settings.mode]}</Txt>
      {settings.mode === 'personalizado' && <View style={{ gap: 8 }}>
        <Txt variant="small" color={colors.text}>Sequência de jogos</Txt>
        <View style={{ flexDirection: 'row', gap: 7, flexWrap: 'wrap' }}>
          {games.map(({ id }) => {
            const position = settings.sequence.indexOf(id);
            return <Button key={id} compact kind={position >= 0 ? 'primary' : 'secondary'}
              label={position >= 0 ? `${position + 1}. ${gameNames[id]}` : gameNames[id]} onPress={() => toggleSequence(id)}/>;
          })}
        </View>
      </View>}
      <Select label="Rodadas por jogo" values={[1, 2, 3, 4, 5].map(round => ({ value: String(round), label: String(round) }))}
        value={String(settings.rounds)} onChange={round => update({ rounds: Number(round) })}/>
      <Select label="Cronômetro" values={[30, 45, 60, 90, 120].map(seconds => ({ value: String(seconds), label: `${seconds}s` }))}
        value={String(settings.seconds)} onChange={seconds => update({ seconds: Number(seconds) })}/>
    </Panel>
    <Panel>
      <Txt variant="heading">{gameNames[gameId]}</Txt>
      {!!game.categories?.length && <Select label="Categoria" value={settings.category}
        values={[{ value: '', label: 'Todas' }, ...game.categories.map(category => ({ label: category, value: category }))]}
        onChange={category => update({ category })}/>}
      {game.settings?.map(setting => {
        const value = settings.gameSettings[setting.id] ?? setting.defaultValue;
        const values = setting.type === 'toggle'
          ? [{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]
          : setting.type === 'choice' ? setting.options ?? []
          : Array.from({ length: (setting.max ?? 4) - (setting.min ?? 1) + 1 }, (_, i) => {
            const quantity = String(i + (setting.min ?? 1));
            return { label: quantity, value: quantity };
          });
        return <Select key={setting.id} label={setting.label} values={values} value={String(value)}
          onChange={option => update({ gameSettings: { ...settings.gameSettings, [setting.id]: setting.type === 'toggle' ? option === 'true' : setting.type === 'number' ? Number(option) : option } })}/>;
      })}
      {(['most-likely', 'stop', 'sync', 'drawing-telephone', 'chaotic-story'] as GameId[]).includes(gameId) &&
        <Field label={gameId === 'stop' ? 'Categorias personalizadas (uma por linha)' : 'Conteúdo personalizado (um item por linha)'}
          value={custom} onChangeText={value => { setCustom(value); update({ customContent: contentService.validEntries(value) }); }}
          multiline maxLength={4000} placeholder="Adicione itens para a sua galera"/>}
    </Panel>
  </>;
}

export function RoomSettingsScreen() {
  const router = useRouter();
  const room = useLocal(state => state.room);
  const activeId = useLocal(state => state.activeId);
  const match = useLocal(state => state.match);
  if (!room) return <RoomRequired/>;
  return <Page maxWidth={820}>
    <Back label="Lobby" onPress={() => router.replace('/lobby')}/>
    <Txt variant="display">Configurar sala</Txt>
    {room.hostId === activeId && !match ? <SettingsForm key={room.gameId} room={room}/>
      : <Panel><Txt>{match ? 'As configurações ficam disponíveis no lobby após a partida.' : 'O anfitrião pode alterar as configurações da sala.'}</Txt></Panel>}
    <Button label="Voltar ao lobby" onPress={() => router.replace('/lobby')} style={{ alignSelf: 'flex-start' }}/>
  </Page>;
}

export function TutorialScreen() {
  const router = useRouter();
  const room = useLocal(state => state.room);
  const start = useLocal(state => state.startMatch);
  const [error, setError] = useState(false);
  if (!room) return <RoomRequired/>;
  const game = gameRegistry[room.gameId];
  return <Page maxWidth={780}>
    <Back label="Lobby" onPress={() => router.replace('/lobby')}/>
    <Txt variant="display">Antes de jogar</Txt>
    <Panel>
      <Tag label="SIMULAÇÃO LOCAL"/>
      <Txt>Na partida, alterne a perspectiva para agir como cada jogador. Passe o dispositivo sem revelar as pistas privadas de quem acabou de jogar.</Txt>
      {room.settings.mode === 'classico' && <>
        <Txt variant="heading">{gameNames[game.id]}</Txt>
        {game.rules.map(rule => <Txt key={rule} variant="muted">{rule}</Txt>)}
      </>}
      {error && <Txt color={colors.error} variant="small">Confira o número de jogadores, a prontidão e o anfitrião no lobby.</Txt>}
      <Button label="Começar partida" icon={Play} onPress={() => start() ? router.replace('/play') : setError(true)}/>
    </Panel>
  </Page>;
}
