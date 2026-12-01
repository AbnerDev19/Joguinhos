import { usePathname, useRouter, type Href } from 'expo-router';
import { Download, DoorOpen, Gamepad2, History, Home, Settings2, Wifi } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocal } from '../stores/local';
import { colors, fonts } from '../theme';
import { LogoMark } from './Art';
import { Avatar, Button, Txt, type PointerState } from './ui';

const sourceArchive = process.env.EXPO_PUBLIC_CAOS_ARCHIVE;

const navItems = [
  { label: 'Início', href: '/', Icon: Home },
  { label: 'Jogos', href: '/catalog', Icon: Gamepad2 },
  { label: 'Histórico', href: '/history', Icon: History },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const room = useLocal(state => state.room);
  const profile = useLocal(state => state.profile);
  const mobile = width < 690;
  const openRoom = () => router.push(room ? '/lobby' : '/create');
  const open = (href: Href) => router.push(href);
  const current = (href: string) => href === pathname || (href === '/catalog' && pathname.startsWith('/game/'));

  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
    <View style={{ backgroundColor: colors.header, borderBottomWidth: 1, borderColor: colors.border }}>
      <View style={{
        width: '100%', maxWidth: 1240, paddingHorizontal: width < 560 ? 20 : 38, alignSelf: 'center',
        minHeight: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      }}>
        <Pressable onPress={() => open('/')} accessibilityRole="link" accessibilityLabel="CAOS, início" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <LogoMark size={36} />
          <Txt style={{ fontFamily: fonts.heading, fontSize: 26, letterSpacing: -1.45, lineHeight: 31 }}>CAOS<Txt color={colors.primary} style={{ fontFamily: fonts.heading, fontSize: 26, lineHeight: 31 }}>.</Txt></Txt>
        </Pressable>
        {!mobile && <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'stretch', gap: 28 }}>
          {navItems.map(({ href, label, Icon }) => {
            const selected = current(href);
            return <Pressable key={href} accessibilityRole="link" accessibilityState={{ selected }} onPress={() => open(href)}
              style={({ hovered }: PointerState) => ({
                flexDirection: 'row', alignItems: 'center', gap: 7, borderBottomWidth: 2,
                borderColor: selected ? colors.primary : 'transparent', paddingHorizontal: 2,
                opacity: hovered ? .72 : 1,
              })}>
              <Icon size={16} color={selected ? colors.primary : colors.muted} strokeWidth={2.15}/>
              <Txt variant="small" color={selected ? colors.primary : colors.muted} style={{ fontSize: 13 }}>{label}</Txt>
            </Pressable>;
          })}
        </View>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: mobile ? 9 : 15 }}>
          <Pressable onPress={() => open('/settings')} accessibilityRole="button" accessibilityLabel="Configurações"
            style={{ minHeight: 38, minWidth: 30, justifyContent: 'center', alignItems: 'center' }}>
            <Settings2 size={19} color={colors.muted}/>
          </Pressable>
          <Pressable onPress={() => open('/profile')} accessibilityRole="button" accessibilityLabel="Meu perfil"><Avatar size={34} index={profile.avatar} /></Pressable>
          <Button onPress={openRoom} kind="secondary" label="Minha sala" icon={DoorOpen} compact/>
        </View>
      </View>
    </View>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View key={pathname} style={{ flexGrow: 1 }}>{children}</View>
      <View style={{ borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.header, paddingVertical: 20 }}>
        <View style={{
          width: '100%', maxWidth: 1240, paddingHorizontal: width < 560 ? 20 : 38, alignSelf: 'center',
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 15, flexWrap: 'wrap',
        }}>
          <Pressable accessibilityRole="button" onPress={() => open('/onboarding')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LogoMark size={24}/><Txt variant="small" color={colors.text}>CAOS</Txt><Txt variant="small">Como jogar</Txt>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 15 }}>
            {Platform.OS === 'web' && sourceArchive && <Button label="Baixar código-fonte" icon={Download} kind="ghost" compact onPress={() => { void Linking.openURL(sourceArchive); }}/>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Wifi color={colors.primary} size={14}/><Txt variant="small">{pathname === '/online' ? 'Sala online' : 'Simulação local'}</Txt></View>
          </View>
        </View>
      </View>
    </ScrollView>
    {mobile && <SafeAreaView edges={['bottom']} style={{ flexDirection: 'row', backgroundColor: colors.header, borderTopWidth: 1, borderColor: colors.border }}>
      {navItems.map(({ href, label, Icon }) => <Pressable key={href} accessibilityRole="link" accessibilityState={{ selected: current(href) }}
        onPress={() => open(href)} style={{ flex: 1, alignItems: 'center', minHeight: 55, justifyContent: 'center', gap: 3 }}>
        <Icon size={19} color={current(href) ? colors.primary : colors.muted}/><Txt variant="small" color={current(href) ? colors.primary : colors.muted}>{label}</Txt>
      </Pressable>)}
    </SafeAreaView>}
  </SafeAreaView>;
}
