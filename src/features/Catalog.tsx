import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowDownRight, ArrowRight, Clock3, DoorOpen, Gamepad2, Plus, UsersRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { GameArt, gamePalette, HeroArt } from '../components/Art';
import { Back, Button, Page, Panel, Tag, Txt, type PointerState } from '../components/ui';
import type { GameModule, GameState } from '../games/core';
import { games, gameRegistry, isGameId } from '../games/registry';
import { useLocal } from '../stores/local';
import { colors, fonts } from '../theme';

const descriptions = {
  impostor: 'Uma palavra secreta. Um blefe. Quem está enganando a galera?',
  'most-likely': 'Vote em quem combina mais com as situações do grupo.',
  'drawing-telephone': 'Uma frase vira desenho. O que sobrou da ideia original?',
  'sleeping-city': 'A noite cai, os papéis ficam em segredo e a cidade decide.',
  'convincing-lie': 'Invente uma resposta que pareça mais real que a verdade.',
  stop: 'Uma letra, várias categorias e uma corrida contra o relógio.',
  'who-am-i': 'Todo mundo sabe quem você é. Faça perguntas para descobrir.',
  'survival-island': 'Explore, negocie e tome decisões para sobreviver na ilha.',
  'music-quiz': 'Reconheça músicas por pistas e ouça desafios originais.',
  'chaotic-story': 'Continue a história com o pouco que sobrou da vez anterior.',
  sync: 'Descubra se sua dupla pensa igual com perguntas surpresa.',
};

export const gameNames = {
  impostor: 'O Impostor',
  'most-likely': 'Quem é mais provável?',
  'drawing-telephone': 'Telefone Desenhado',
  'sleeping-city': 'Cidade Dorme',
  'convincing-lie': 'Mentira Convincente',
  stop: 'Stop — Adedonha',
  'who-am-i': 'Quem sou eu?',
  'survival-island': 'Ilha dos Sobreviventes',
  'music-quiz': 'Qual é a música?',
  'chaotic-story': 'História Caótica',
  sync: 'Sintonia',
};

const filters = [
  { label: 'Todos', ids: games.map(game => game.id) },
  { label: 'Dedução', ids: ['impostor', 'sleeping-city', 'convincing-lie', 'who-am-i'] },
  { label: 'Criatividade', ids: ['drawing-telephone', 'chaotic-story'] },
  { label: 'Social', ids: ['most-likely', 'sync'] },
  { label: 'Agilidade', ids: ['stop', 'music-quiz'] },
  { label: 'Estratégia', ids: ['survival-island'] },
];

function GameCard({ game }: { game: GameModule<GameState> }) {
  const router = useRouter();
  const accent = gamePalette(game.id)[1];
  const group = filters.slice(1).find(filter => filter.ids.includes(game.id))?.label ?? game.category;
  return <Pressable accessibilityRole="link" accessibilityLabel={gameNames[game.id]}
    onPress={() => router.push({ pathname: '/game/[id]', params: { id: game.id } })}
    style={({ hovered, pressed, focused }: PointerState) => ({
      flex: 1, backgroundColor: colors.surface, borderWidth: 1,
      borderColor: hovered || focused ? accent + 'AA' : colors.border,
      borderRadius: 12, overflow: 'hidden', opacity: pressed ? .84 : 1,
    })}>
    <View style={{ height: 123, position: 'relative' }}>
      <GameArt id={game.id} />
      <View style={{ position: 'absolute', left: 10, top: 10, backgroundColor: '#101715D8', borderColor: accent + '55', borderWidth: 1, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4 }}>
        <Txt variant="label" color={accent} style={{ fontSize: 9, letterSpacing: .75 }}>{group.toUpperCase()}</Txt>
      </View>
    </View>
    <View style={{ padding: 14, paddingTop: 12, gap: 6, flexGrow: 1 }}>
      <Txt style={{ fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, letterSpacing: -.4 }}>{gameNames[game.id]}</Txt>
      <Txt variant="muted" style={{ fontSize: 12, lineHeight: 19, flexGrow: 1 }}>{descriptions[game.id]}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.border, marginTop: 5, paddingTop: 9 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><UsersRound size={14} color={colors.muted}/><Txt variant="small" style={{ fontSize: 11 }}>{game.minPlayers}–10 jogadores</Txt></View>
        <ArrowDownRight size={16} color={accent} strokeWidth={2.2}/>
      </View>
    </View>
  </Pressable>;
}

function GameList({ home = false }: { home?: boolean }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState('Todos');
  const columns = width > 1020 ? 4 : width > 730 ? 3 : width > 470 ? 2 : 1;
  const selected = filters.find(item => item.label === filter) ?? filters[0];
  const visible = games.filter(game => selected.ids.includes(game.id));
  const rows = Array.from({ length: Math.ceil(visible.length / columns) }, (_, index) => visible.slice(index * columns, (index + 1) * columns));
  return <View style={{ gap: 17 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
      <View style={{ gap: 4 }}>
        {home ? <Txt variant="heading" style={{ fontSize: 33, lineHeight: 38 }}>Escolha seu jogo</Txt> : <Txt variant="display">Catálogo de jogos</Txt>}
        <Txt variant="muted">{home ? 'Filtre por estilo ou abra um jogo para ver as regras.' : 'Encontre o jogo certo para a sua galera.'}</Txt>
      </View>
      {home && <Button label="Ver catálogo" onPress={() => router.push('/catalog')} kind="ghost" icon={ArrowRight} compact/>}
    </View>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
      {filters.map(item => <Pressable key={item.label} accessibilityRole="button" accessibilityState={{ selected: item.label === filter }}
        onPress={() => setFilter(item.label)} style={({ hovered }: PointerState) => ({
          borderRadius: 6, borderWidth: 1, minHeight: 34, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center',
          backgroundColor: item.label === filter ? '#1B3830' : colors.header,
          borderColor: item.label === filter ? '#356253' : colors.border, opacity: hovered ? .76 : 1,
        })}>
        <Txt variant="small" color={item.label === filter ? colors.primary : colors.muted}>{item.label}</Txt>
      </Pressable>)}
    </View>
    <View style={{ gap: 15 }}>
      {rows.map(row => <View key={row[0].id} style={{ flexDirection: 'row', gap: 15 }}>
        {row.map(game => <GameCard key={game.id} game={game} />)}
        {Array.from({ length: columns - row.length }, (_, index) => <View key={index} style={{ flex: 1 }}/>)}
      </View>)}
    </View>
  </View>;
}

export function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 790;
  return <Page>
    <View style={{
      position: 'relative', overflow: 'hidden', minHeight: compact ? 440 : 387, borderRadius: 17,
      borderWidth: 1, borderColor: '#286355', backgroundColor: '#102721', justifyContent: 'center',
    }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#132C25' }}/>
      <View pointerEvents="none" style={compact
        ? { height: width < 500 ? 232 : 285, width: '100%', opacity: .82, position: 'absolute', right: -19, bottom: -12 }
        : { width: '55%', height: '100%', position: 'absolute', right: 2, top: 0 }}>
        <HeroArt />
      </View>
      <View style={{ padding: compact ? 23 : 42, alignItems: 'flex-start', gap: 16, width: compact ? '100%' : '57%', paddingBottom: compact ? 190 : 42 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#163D33', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 5, borderWidth: 1, borderColor: '#377161' }}>
          <View style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: colors.primary }} />
          <Txt variant="label" color={colors.primary} style={{ letterSpacing: 1.1, fontSize: 10 }}>JOGOS DE FESTA</Txt>
        </View>
        <Txt variant="display" style={{ fontSize: compact ? (width < 410 ? 43 : 49) : 68, lineHeight: compact ? 48 : 68, letterSpacing: compact ? -2.4 : -4.2 }}>
          {'O jogo começa\n'}<Txt color={colors.primary} style={{ fontFamily: fonts.heading, fontSize: compact ? (width < 410 ? 43 : 49) : 68, lineHeight: compact ? 48 : 68, letterSpacing: compact ? -2.4 : -4.2 }}>com o caos.</Txt>
        </Txt>
        <Txt color="#B7CEC4" style={{ maxWidth: 370, fontSize: 15, lineHeight: 24 }}>
          Reúna até 10 pessoas e escolha entre 11 minijogos de blefe, desenho e estratégia.
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9, marginTop: 4 }}>
          <Button label="Jogar em um celular" icon={Plus} onPress={() => router.push('/local')}/>
          <Button label="Jogar online" kind="secondary" onPress={() => router.push('/online')}/>
          <Button label="Entrar com código" icon={DoorOpen} kind="secondary" onPress={() => router.push('/join')}
            style={{ backgroundColor: '#18342C', borderColor: '#376458' }}/>
        </View>
      </View>
    </View>
    <GameList home/>
  </Page>;
}

export function CatalogScreen() {
  return <Page><GameList /></Page>;
}

export function GameDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const room = useLocal(state => state.room);
  const changeGame = useLocal(state => state.changeGame);
  const activeId = useLocal(state => state.activeId);
  if (!isGameId(id)) return <Page><Back/><Panel><Txt variant="heading">Jogo indisponível</Txt><Button label="Ver catálogo" onPress={() => router.replace('/catalog')}/></Panel></Page>;
  const game = gameRegistry[id];
  const accent = gamePalette(id)[1];
  function start() {
    if (room && id && room.hostId === activeId && !useLocal.getState().match) {
      changeGame(game.id);
      router.push('/lobby');
    } else {
      router.push({ pathname: '/create', params: { ...(id ? { game: id } : {}) } });
    }
  }
  return <Page maxWidth={850}>
    <Back label="Catálogo" onPress={() => router.push('/catalog')}/>
    <Panel style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ height: 220 }}><GameArt id={id}/></View>
      <View style={{ padding: 23, gap: 13 }}>
        <Tag label={game.category.toLocaleUpperCase('pt-BR')} color={accent}/>
        <Txt variant="display">{game.title}</Txt>
        <Txt variant="muted">{descriptions[id]}</Txt>
        <View style={{ flexDirection: 'row', gap: 19, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}><UsersRound color={accent} size={17}/><Txt variant="small">{game.minPlayers}–10 jogadores</Txt></View>
          <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}><Clock3 color={accent} size={17}/><Txt variant="small">{game.duration}</Txt></View>
        </View>
        <Button label="Jogar em um celular" onPress={() => router.push({ pathname: '/local', params: { game: game.id } })} icon={Gamepad2} style={{ alignSelf: 'flex-start' }}/>
        <Button kind="secondary" label={room && room.hostId === activeId && !useLocal.getState().match ? 'Selecionar na sala' : 'Criar sala com este jogo'} onPress={start} icon={Gamepad2} style={{ alignSelf: 'flex-start' }}/>
      </View>
    </Panel>
    <Panel>
      <Txt variant="heading">Como jogar</Txt>
      {game.rules.map((rule, index) => <View key={rule} style={{ flexDirection: 'row', gap: 12 }}>
        <Txt variant="label" color={accent} style={{ paddingTop: 3 }}>{String(index + 1).padStart(2, '0')}</Txt>
        <Txt style={{ flex: 1 }}>{rule}</Txt>
      </View>)}
    </Panel>
  </Page>;
}
