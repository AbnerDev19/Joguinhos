import { Check, Eye, EyeOff, Shield } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Avatar, Button, Panel, Toast, Txt } from '../components/ui';
import { game, impostorPrivateCard, impostorPrivateClue, isImpostorHandoff, seenImpostorPlayers, type ImpostorState } from '../games/impostor';
import { answerFormat, impostorCategories } from '../games/impostor/words';
import { useLocal } from '../stores/local';
import { colors } from '../theme';
import { ImpostorThemeSelect } from './ImpostorThemeSelect';

type Screen = { kind: 'handoff' | 'card'; playerId: string } | { kind: 'host' };

export function ImpostorRound({ state, finish }: { state: ImpostorState; finish: () => void }) {
  const [screen, setScreen] = useState<Screen>();
  const [error, setError] = useState(false);
  const savedCategory = useLocal(store => store.room?.settings.category ?? '');
  const canRematch = useLocal(store => store.match?.onePhone === true);
  const currentTheme = state.theme ?? (impostorCategories.includes(savedCategory) ? savedCategory : '');
  const [nextTheme, setNextTheme] = useState(currentTheme);
  const host = state.players[0];
  const seen = seenImpostorPlayers(state);
  const handingOff = isImpostorHandoff(state);
  const view = game.view(state, host.id);
  const format = answerFormat(state.word);

  function submit(playerId: string, id: string, value?: string) {
    const store = useLocal.getState();
    store.switchPlayer(playerId);
    store.showOnePhone();
    const accepted = store.submit({ id, value });
    setError(!accepted);
    if (accepted) setScreen(undefined);
  }

  function rematch() {
    const accepted = useLocal.getState().startOnePhone('impostor', state.players.map(player => player.name), state.totalRounds,
      nextTheme, { impostors: state.count, previousCard: state.word });
    setError(!accepted);
  }

  if (screen?.kind === 'host' && state.phase !== 'result') return <Panel>
    <Txt variant="heading">Área do dono do celular</Txt>
    <Txt>Devolva o celular a {host.name}. Revele os papéis quando a votação presencial terminar.</Txt>
    <Button label="Confirmar revelação" icon={Shield} onPress={() => submit(host.id, 'reveal-roles')}/>
    <Button label="Voltar ao debate" kind="secondary" onPress={() => setScreen(undefined)}/>
    {error && <Toast warning message="Não foi possível revelar agora. Tente novamente."/>}
  </Panel>;

  if (screen && screen.kind !== 'host' && state.phase !== 'result') {
    const player = state.players.find(candidate => candidate.id === screen.playerId);
    const alreadySeen = seen.includes(screen.playerId);
    const card = impostorPrivateCard(state, screen.playerId);
    const clue = impostorPrivateClue(state, screen.playerId);
    const closeLabel = handingOff ? 'Voltar aos nomes' : 'Voltar ao debate';
    return <Panel>
      <Txt variant="heading">{screen.kind === 'handoff' ? 'Agora é ' + player?.name : player?.name}</Txt>
      {screen.kind === 'handoff' ? <>
        <Txt variant="muted">Passe o celular antes de abrir o cartão.</Txt>
        <Button label="Mostrar minha tela" icon={Eye} onPress={() => setScreen({ kind: 'card', playerId: screen.playerId })}/>
      </> : <>
        <View style={{ padding: 15, borderRadius: 9, backgroundColor: colors.primaryDark }}>
          <Txt variant="heading" color={colors.primary}>{card}</Txt>
          {clue && <Txt>Dica · {clue}</Txt>}
        </View>
        {!alreadySeen && <Button label="Já vi" icon={Check} onPress={() => submit(screen.playerId, 'seen')}/>}
      </>}
      <Button label={closeLabel} kind="secondary" icon={EyeOff} onPress={() => setScreen(undefined)}/>
      {error && <Toast warning message="Não foi possível confirmar agora. Tente novamente."/>}
    </Panel>;
  }

  if (state.phase === 'result') return <Panel>
    <Txt variant="heading">{view.title}</Txt>
    <Txt>{view.description}</Txt>
    {view.entries?.map(entry => <View key={entry.playerId} style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
      <Txt>{entry.label}</Txt><Txt color={entry.value === 'Impostor' ? colors.coral : colors.success}>{entry.value}</Txt>
    </View>)}
    {(!state.complete || canRematch) && <ImpostorThemeSelect label="Escolher tema da próxima rodada" value={nextTheme} onChange={setNextTheme}/>}
    {state.complete ? <>
      {canRematch && <Button label="Jogar de novo com a mesma galera" onPress={rematch}/>}
      <Button label="Terminar partida" kind={canRematch ? 'secondary' : 'primary'} onPress={finish}/>
    </> : <Button label="Próxima rodada" onPress={() => submit(host.id, 'next', nextTheme)}/>}
    {error && <Toast warning message="Não foi possível começar outra rodada. Tente novamente."/>}
  </Panel>;

  return <>
    <Panel>
      <Txt variant="heading">{handingOff ? 'Toque no seu nome' : format ? 'Consultar minha pergunta' : 'Consultar minha palavra'}</Txt>
      {currentTheme && <Txt variant="small">Tema da rodada · {currentTheme}</Txt>}
      <Txt variant="muted">{handingOff ? 'Cada jogador deve ver o próprio cartão e tocar em Já vi.' : 'Toque no seu nome para reabrir seu cartão em segredo.'}</Txt>
      {format && <Txt>{format} Guardem a pergunta em segredo.</Txt>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        {state.players.map(player => {
          const confirmed = seen.includes(player.id);
          const status = confirmed ? 'Já viu' : 'Ainda não viu';
          const tint = confirmed ? colors.success : colors.error;
          return <Pressable key={player.id} accessibilityRole="button" accessibilityLabel={player.name + ', ' + status}
            onPress={() => { setError(false); setScreen({ kind: 'handoff', playerId: player.id }); }}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: tint,
              borderRadius: 8, padding: 8, minHeight: 48,
              backgroundColor: confirmed ? '#17362A' : '#42221F', opacity: pressed ? .76 : 1,
            })}>
            <Avatar index={player.avatar} size={26}/>
            <View><Txt color={tint}>{player.name}</Txt><Txt variant="small" color={tint}>{status}</Txt></View>
          </Pressable>;
        })}
      </View>
    </Panel>
    {!handingOff && <Panel>
      <Txt variant="heading">{view.title}</Txt>
      <Txt>{view.description}</Txt>
      {view.entries?.map(entry => <View key={entry.playerId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Txt variant="small">{entry.label}</Txt><Txt>{entry.value}</Txt>
      </View>)}
      <Button label="Área do dono do celular" icon={Shield} kind="secondary" onPress={() => { setError(false); setScreen({ kind: 'host' }); }}/>
    </Panel>}
  </>;
}
