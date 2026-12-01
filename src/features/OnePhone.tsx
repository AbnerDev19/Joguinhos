import { useLocalSearchParams, useRouter } from 'expo-router';
import { Play, Plus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Back, Button, Field, Page, Panel, Select, Txt } from '../components/ui';
import type { GameId } from '../games/core';
import { maxImpostors } from '../games/impostor';
import { gameRegistry, games, isGameId } from '../games/registry';
import { useLocal } from '../stores/local';
import { ImpostorThemeSelect } from './ImpostorThemeSelect';

export function OnePhoneScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ game?: string }>();
  const pending = useLocal(state => state.match);
  if (isGameId(params.game)) return <OnePhoneSetup key={params.game} gameId={params.game}/>;

  return <Page maxWidth={760}>
    <Back label="Início" onPress={() => router.replace('/')}/>
    <Txt variant="display">Jogar em um celular</Txt>
    {pending?.onePhone && !pending.state.complete && <Button label="Continuar partida" kind="secondary" onPress={() => router.push('/play')}/>}
    <Panel>
      <Txt variant="heading">Escolha o jogo</Txt>
      {games.map(game => <Button key={game.id} label={game.title} kind="secondary"
        onPress={() => router.push({ pathname: '/local', params: { game: game.id } })}/>)}
    </Panel>
  </Page>;
}

function OnePhoneSetup({ gameId }: { gameId: GameId }) {
  const router = useRouter();
  const profile = useLocal(state => state.profile);
  const pending = useLocal(state => state.match);
  const start = useLocal(state => state.startOnePhone);
  const game = gameRegistry[gameId];
  const [rounds, setRounds] = useState(1);
  const [impostors, setImpostors] = useState(1);
  const [category, setCategory] = useState('');
  const [names, setNames] = useState(() => Array.from({ length: game.minPlayers }, (_, index) =>
    index === 0 ? profile.name : 'Jogador ' + (index + 1)));
  const [confirmNew, setConfirmNew] = useState(false);
  const maximum = maxImpostors(names.length);
  const impostorCount = Math.min(impostors, maximum);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
      let active = true;
      void navigator.serviceWorker.ready.then(() => { if (active) setOfflineReady(true); });
      return () => { active = false; };
    }
  }, []);

  function begin() {
    if (pending && !pending.state.complete && !confirmNew) { setConfirmNew(true); return; }
    if (start(gameId, names, rounds, category, { impostors: impostorCount })) router.push('/play');
  }

  return <Page maxWidth={760}>
    <Back label="Início" onPress={() => router.replace('/')}/>
    <Txt variant="display">{game.title}</Txt>
    <Txt variant="muted">Passe o aparelho a cada vez. A tela fica coberta até o próximo jogador estar pronto.</Txt>
    {offlineReady && <Txt variant="small">Disponível offline neste navegador.</Txt>}
    {pending?.onePhone && pending.gameId === gameId && !pending.state.complete && <Button label="Continuar partida" kind="secondary" onPress={() => router.push('/play')}/>}
    <Panel>
      {gameId === 'impostor' && <ImpostorThemeSelect label="Escolher tema da rodada" value={category} onChange={setCategory}/>}
      <Select label="Rodadas" value={String(rounds)} onChange={value => setRounds(Number(value))}
        values={[1, 3, 5].map(count => ({ label: String(count), value: String(count) }))}/>
      {gameId !== 'impostor' && !!game.categories?.length && <Select label={gameId === 'music-quiz' ? 'Gênero musical' : 'Categoria'} value={category} onChange={setCategory}
          values={[{ label: 'Sortear entre todas', value: '' }, ...game.categories.map(name => ({ label: name, value: name }))]}/>}
    </Panel>
    <Panel>
      <Txt variant="heading">Jogadores</Txt>
      {names.map((name, index) => <Field key={index} label={'Jogador ' + (index + 1)} value={name} maxLength={24}
        onChangeText={value => setNames(previous => previous.map((item, i) => i === index ? value : item))}/>)}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button label="Adicionar jogador" icon={Plus} compact kind="secondary" disabled={names.length >= 10}
          onPress={() => setNames(previous => [...previous, 'Jogador ' + (previous.length + 1)])}/>
        {names.length > game.minPlayers && <Button label="Remover último" compact kind="ghost" onPress={() => setNames(previous => previous.slice(0, -1))}/>}
      </View>
      {gameId === 'impostor' && <>
        <Select label="Quantidade de impostores" value={String(impostorCount)} onChange={value => setImpostors(Number(value))}
          values={Array.from({ length: maximum }, (_, index) => ({
            label: index === 0 ? '1 impostor' : (index + 1) + ' impostores', value: String(index + 1),
          }))}/>
        {maximum === 1 && <Txt variant="small">Com 5 jogadores, você pode escolher 2 impostores.</Txt>}
      </>}
      {confirmNew && <Txt variant="small">Começar outra partida encerra a atual.</Txt>}
      <Button label={confirmNew ? 'Começar nova partida' : 'Começar a jogar'} icon={Play} onPress={begin}
        disabled={names.length < game.minPlayers || names.some(name => !name.trim())}/>
    </Panel>
  </Page>;
}
