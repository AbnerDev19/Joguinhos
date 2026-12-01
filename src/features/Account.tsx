import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ArrowRight, AudioLines, Gamepad2, History, Radio, Settings2, Smartphone, Sparkles,
  Trophy, UserRound, Users, Wifi, WifiOff,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Switch, View, type ViewStyle } from 'react-native';
import { Avatar, Back, Button, Field, Page, Panel, Tag, Txt } from '../components/ui';
import { gameRegistry } from '../games/registry';
import type { GamePlayer } from '../games/core';
import type { MatchRecord } from '../services/contracts';
import { useLocal } from '../stores/local';
import { colors, fonts } from '../theme';

type AccountIcon = typeof UserRound;

function ScreenTitle({ icon: Icon, title, detail }: { icon: AccountIcon; title: string; detail: string }) {
  return (
    <View style={styles.titleGroup}>
      <View style={styles.iconPlate}>
        <Icon size={23} color={colors.primary} strokeWidth={1.8} />
      </View>
      <Txt variant="display">{title}</Txt>
      <Txt variant="muted" style={styles.detail}>{detail}</Txt>
    </View>
  );
}

function EmptyState({ icon: Icon, title, detail }: { icon: AccountIcon; title: string; detail: string }) {
  const router = useRouter();
  return (
    <Panel style={styles.empty}>
      <View style={styles.iconPlate}>
        <Icon size={24} color={colors.primary} strokeWidth={1.8} />
      </View>
      <Txt variant="heading" style={styles.center}>{title}</Txt>
      <Txt variant="muted" style={styles.center}>{detail}</Txt>
      <Button label="Ver os jogos" icon={Gamepad2} kind="secondary" onPress={() => router.push('/catalog')} />
    </Panel>
  );
}

const avatarChoices = [
  'Turquesa', 'Dourado', 'Coral', 'Azul', 'Verde-limão', 'Laranja',
  'Verde-claro', 'Pêssego', 'Ciano', 'Areia', 'Verde-folha', 'Verde-mar',
];

export function ProfileScreen() {
  const router = useRouter();
  const profile = useLocal(state => state.profile);
  const saveProfile = useLocal(state => state.saveProfile);
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setAvatar(profile.avatar);
  }, [profile.name, profile.avatar]);

  function save() {
    if (!name.trim()) return;
    saveProfile(name, avatar);
    setSaved(true);
  }

  return (
    <Page maxWidth={720}>
      <Back label="Início" onPress={() => router.replace('/')} />
      <ScreenTitle icon={UserRound} title="Meu perfil" detail="Escolha como a galera vai ver você na sala." />
      <Panel style={styles.stack}>
        <View style={styles.profilePreview}>
          <Avatar index={avatar} size={72} />
          <View style={styles.flex}>
            <Txt variant="heading" style={styles.wrap}>{name.trim() || 'Seu nome'}</Txt>
            <Txt variant="muted">Perfil local</Txt>
          </View>
        </View>
        <Field
          label="Nome de exibição"
          accessibilityLabel="Nome de exibição"
          placeholder="Como podemos chamar você?"
          value={name}
          maxLength={24}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={save}
          onChangeText={text => {
            setName(text);
            setSaved(false);
          }}
        />
        <View style={styles.avatarGroup}>
          <Txt variant="label">Escolha seu avatar</Txt>
          <View style={styles.avatarList}>
            {avatarChoices.map((label, index) => (
              <Pressable
                key={label}
                onPress={() => {
                  setAvatar(index);
                  setSaved(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Avatar ${label}`}
                accessibilityState={{ selected: avatar === index }}
                style={({ pressed }) => [
                  styles.avatarChoice,
                  avatar === index && styles.selectedAvatar,
                  pressed && styles.pressed,
                ]}
              >
                <Avatar index={index} size={36} />
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.inline}>
          <Button
            label="Salvar perfil"
            onPress={save}
            disabled={!name.trim()}
            icon={UserRound}
          />
          <View accessibilityLiveRegion="polite">
            {saved && <Txt variant="small" color={colors.success}>Perfil salvo.</Txt>}
          </View>
        </View>
      </Panel>
    </Page>
  );
}

function SettingRow({
  icon: Icon, title, detail, value, onValueChange,
}: {
  icon: AccountIcon;
  title: string;
  detail: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.setting}>
      <View style={styles.smallIcon}>
        <Icon size={19} color={colors.primary} strokeWidth={1.8} />
      </View>
      <View style={[styles.flex, styles.settingText]}>
        <Txt variant="body" style={styles.strong}>{title}</Txt>
        <Txt variant="muted">{detail}</Txt>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={value ? colors.onPrimary : colors.text}
      />
    </View>
  );
}

export function SettingsScreen() {
  const router = useRouter();
  const preferences = useLocal(state => state.preferences);
  const setPreference = useLocal(state => state.setPreference);
  const room = useLocal(state => state.room);
  return (
    <Page maxWidth={720}>
      <Back label="Início" onPress={() => router.replace('/')} />
      <ScreenTitle icon={Settings2} title="Configurações" detail="Ajuste o som, a vibração e o movimento do CAOS." />
      <Panel>
        <SettingRow icon={AudioLines} title="Efeitos sonoros" detail="Sons nas interações e na contagem." value={preferences.sound} onValueChange={value => setPreference('sound', value)} />
        <View style={styles.divider} />
        <SettingRow icon={Smartphone} title="Feedback tátil" detail="Vibração nos dispositivos compatíveis." value={preferences.haptics} onValueChange={value => setPreference('haptics', value)} />
        <View style={styles.divider} />
        <SettingRow icon={Sparkles} title="Reduzir movimento" detail="Atenua transições e animações." value={preferences.reducedMotion} onValueChange={value => setPreference('reducedMotion', value)} />
      </Panel>
      {room && (
        <Panel style={styles.settingPanel}>
          <View style={styles.flex}>
            <Txt variant="heading">Conexão da sala</Txt>
            <Txt variant="muted">Teste a saída e a volta de um jogador.</Txt>
          </View>
          <Button label="Simular conexão" kind="secondary" icon={Radio} onPress={() => router.push('/connection')} />
        </Panel>
      )}
    </Page>
  );
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

function isCompetitive(record: MatchRecord) {
  return record.gameIds.some(id => !gameRegistry[id].cooperative)
    || Object.values(record.scores).some(points => points > 0);
}

interface ScoredPlayer extends GamePlayer {
  points: number;
  matches: number;
}

function sortedByScore(a: ScoredPlayer, b: ScoredPlayer) {
  return b.points - a.points || a.name.localeCompare(b.name, 'pt-BR');
}

function rankingRows(history: MatchRecord[], currentProfile: GamePlayer) {
  const totals = new Map<string, ScoredPlayer>();
  for (const match of history) {
    if (!isCompetitive(match)) continue;
    for (const snapshot of match.players) {
      const player = snapshot.id === currentProfile.id ? currentProfile : snapshot;
      const current = totals.get(player.id);
      totals.set(player.id, {
        ...(current ?? player),
        points: (current?.points ?? 0) + (match.scores[player.id] ?? 0),
        matches: (current?.matches ?? 0) + 1,
      });
    }
  }
  return [...totals.values()].sort(sortedByScore);
}

function matchLabel(match: MatchRecord) {
  return match.gameIds.map(id => gameRegistry[id].title).join(' · ');
}

function MatchCard({ match }: { match: MatchRecord }) {
  const [showStory, setShowStory] = useState(false);
  const competitive = isCompetitive(match);
  const score = Math.max(0, ...Object.values(match.scores));
  const leaders = match.players.filter(player => (match.scores[player.id] ?? 0) === score);
  const summary = competitive
    ? `${leaders.length > 1 ? 'Empate' : 'Liderança'} · ${leaders.map(player => player.name).join(', ')}`
    : 'Atividade concluída pelo grupo';
  return (
    <Panel style={styles.match}>
      <View style={styles.matchHeader}>
        <Txt variant="small" color={colors.muted}>{dateFormat.format(match.endedAt)}</Txt>
        <Tag label={competitive ? `${match.players.length} jogadores` : 'Cooperativo'} />
      </View>
      <Txt variant="heading">{matchLabel(match)}</Txt>
      <Txt variant="muted">{summary}{competitive && ` · ${score} pts`}</Txt>
      <View style={styles.matchAvatars}>
        {match.players.map(player => <Avatar key={player.id} index={player.avatar} size={25} />)}
      </View>
      {match.story && <Button label={showStory ? 'Ocultar resultado salvo' : 'Ler resultado salvo'} kind="secondary" compact onPress={() => setShowStory(value => !value)}/>}
      {showStory && match.story && <Txt>{match.story}</Txt>}
    </Panel>
  );
}

export function HistoryScreen() {
  const router = useRouter();
  const history = useLocal(state => state.history);
  return (
    <Page maxWidth={760}>
      <Back label="Início" onPress={() => router.replace('/')} />
      <ScreenTitle icon={History} title="Histórico" detail="Reveja as partidas concluídas neste dispositivo." />
      <Button label="Ver ranking local" kind="secondary" icon={Trophy} onPress={() => router.push('/ranking')} style={{ alignSelf: 'flex-start' }}/>
      {history.length ? (
        <View style={styles.matchList}>
          {history.map(match => <MatchCard key={match.id} match={match} />)}
        </View>
      ) : (
        <EmptyState icon={History} title="Nenhuma partida por aqui" detail="Ao concluir uma partida, o resultado aparece aqui." />
      )}
    </Page>
  );
}

export function RankingScreen() {
  const router = useRouter();
  const history = useLocal(state => state.history);
  const profile = useLocal(state => state.profile);
  const rows = rankingRows(history, profile);
  return (
    <Page maxWidth={760}>
      <Back label="Início" onPress={() => router.replace('/')} />
      <ScreenTitle icon={Trophy} title="Ranking local" detail="Pontuação acumulada nas partidas competitivas deste dispositivo." />
      {rows.length ? (
        <Panel>
          {rows.map((player, index) => {
            const position = rows.findIndex(other => other.points === player.points) + 1;
            return (
              <View key={player.id}>
                {index > 0 && <View style={styles.divider} />}
                <View style={styles.rankRow}>
                  <Txt
                    variant="heading"
                    color={position === 1 ? colors.gold : colors.muted}
                    style={styles.position}
                  >{position}º</Txt>
                  <Avatar index={player.avatar} size={40} />
                  <View style={styles.flex}>
                    <Txt variant="body" style={styles.strong}>{player.name}</Txt>
                    <Txt variant="muted">{player.matches} {player.matches === 1 ? 'partida' : 'partidas'}</Txt>
                  </View>
                  <Txt variant="heading" color={colors.primary}>{player.points} pts</Txt>
                </View>
              </View>
            );
          })}
        </Panel>
      ) : (
        <EmptyState icon={Trophy} title="O pódio está vazio" detail="Complete uma partida competitiva para pontuar." />
      )}
    </Page>
  );
}

const onboarding = [
  { icon: Gamepad2, title: 'Escolha o jogo da vez', detail: 'O catálogo mostra as regras e o mínimo de jogadores de cada minijogo.' },
  { icon: Users, title: 'Monte a sala', detail: 'Crie seu grupo e adicione até 10 participantes à simulação local.' },
  { icon: Smartphone, title: 'Passe a vez', detail: 'Alterne a perspectiva para cada pessoa responder, desenhar ou votar no mesmo dispositivo.' },
];

export function OnboardingScreen() {
  const router = useRouter();
  const dismiss = useLocal(state => state.dismissOnboarding);
  function finish() {
    dismiss();
    router.replace('/');
  }
  return (
    <Page maxWidth={720}>
      <ScreenTitle icon={Gamepad2} title="Como jogar" detail="Reúna a galera e comece uma partida no mesmo dispositivo." />
      <Panel>
        {onboarding.map(({ icon: Icon, title, detail }, index) => (
          <View key={title}>
            {index > 0 && <View style={styles.divider} />}
            <View style={styles.setting}>
              <View style={styles.smallIcon}>
                <Icon size={20} color={colors.primary} strokeWidth={1.8} />
              </View>
              <View style={[styles.flex, styles.settingText]}>
                <Txt variant="heading">{title}</Txt>
                <Txt variant="muted">{detail}</Txt>
              </View>
            </View>
          </View>
        ))}
      </Panel>
      <View style={styles.inline}>
        <Button label="Começar" icon={ArrowRight} onPress={finish} />
        <Button label="Pular" kind="ghost" onPress={finish} />
      </View>
    </Page>
  );
}

export function ConnectionScreen() {
  const router = useRouter();
  const room = useLocal(state => state.room);
  const match = useLocal(state => state.match);
  const activeId = useLocal(state => state.activeId);
  const setConnected = useLocal(state => state.setConnected);
  const member = room?.players.find(player => player.id === activeId);
  const destination = match ? '/play' : room ? '/lobby' : '/';

  function goBack() {
    router.replace(destination);
  }

  return (
    <Page maxWidth={720}>
      <Back label={match ? 'Partida' : room ? 'Lobby' : 'Início'} onPress={goBack} />
      <ScreenTitle
        icon={member?.connected ? Wifi : WifiOff}
        title="Conexão simulada"
        detail="Teste a reconexão de um jogador durante a sessão local."
      />
      {member ? (
        <Panel style={styles.stack}>
          <View style={styles.profilePreview}>
            <Avatar index={member.avatar} size={56} />
            <View style={styles.flex}>
              <Txt variant="heading">{member.name}</Txt>
              <Txt variant="muted">Perspectiva ativa</Txt>
            </View>
            <Tag label={member.connected ? 'Conectado' : 'Desconectado'} color={member.connected ? colors.success : colors.coral} />
          </View>
          <View style={styles.inline}>
            {member.connected ? (
              <Button label="Simular desconexão" icon={WifiOff} kind="secondary" onPress={() => setConnected(member.id, false)} />
            ) : (
              <Button label="Reconectar jogador" icon={Wifi} onPress={() => setConnected(member.id, true)} />
            )}
            {member.connected && <Button label={match ? 'Voltar à partida' : 'Ir para o lobby'} kind="ghost" icon={ArrowRight} onPress={goBack} />}
          </View>
        </Panel>
      ) : (
        <Panel style={styles.stack}>
          <Txt variant="heading">Nenhuma sala aberta</Txt>
          <Txt variant="muted">Abra uma sala para simular a conexão dos participantes.</Txt>
          <Button label="Voltar ao início" onPress={goBack} />
        </Panel>
      )}
    </Page>
  );
}

const rowCenter: ViewStyle = { flexDirection: 'row', alignItems: 'center' };

const styles = StyleSheet.create({
  titleGroup: { gap: 9, alignItems: 'flex-start' },
  detail: { maxWidth: 560 },
  iconPlate: {
    width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primaryDark,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  smallIcon: {
    width: 40, height: 40, borderRadius: 10, backgroundColor: colors.primaryDark,
    alignItems: 'center', justifyContent: 'center',
  },
  stack: { gap: 20 },
  flex: { flex: 1, minWidth: 0 },
  wrap: { flexShrink: 1 },
  profilePreview: { ...rowCenter, gap: 14 },
  inline: { ...rowCenter, flexWrap: 'wrap', gap: 10, alignSelf: 'flex-start' },
  avatarGroup: { gap: 9 },
  avatarList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  avatarChoice: { padding: 4, borderRadius: 32, borderWidth: 2, borderColor: 'transparent' },
  selectedAvatar: { borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 30 },
  center: { textAlign: 'center' },
  setting: { ...rowCenter, gap: 12, paddingVertical: 12 },
  settingText: { gap: 3 },
  settingPanel: { ...rowCenter, flexWrap: 'wrap', gap: 14 },
  divider: { height: 1, backgroundColor: colors.border },
  strong: { fontFamily: fonts.bold },
  matchList: { gap: 10 },
  match: { gap: 7 },
  matchHeader: { ...rowCenter, justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  matchAvatars: { ...rowCenter, flexWrap: 'wrap', gap: 4, marginTop: 2 },
  rankRow: { ...rowCenter, gap: 10, paddingVertical: 10 },
  position: { width: 37, textAlign: 'center' },
});
