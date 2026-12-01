import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { FontDisplay, useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Component, useEffect, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LogoMark } from '../src/components/Art';
import { Shell } from '../src/components/Shell';
import { Button } from '../src/components/ui';
import { colors } from '../src/theme';

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null; showDetails: boolean }> {
  state = { error: null, showDetails: false } as { error: Error | null; showDetails: boolean };
  static getDerivedStateFromError(error: Error) { return { error }; }
  retry = () => {
    if (Platform.OS === 'web') window.location.reload();
    else this.setState({ error: null, showDetails: false });
  };
  render() {
    const { error, showDetails } = this.state;
    if (!error) return this.props.children;
    return <View style={{ flex: 1, backgroundColor: colors.bg, padding: 26, gap: 20, alignItems: 'center', justifyContent: 'center' }}>
      <LogoMark size={55}/><Text style={{ color: colors.text, fontSize: 22 }}>O CAOS teve um problema ao carregar.</Text>
      <Button label="Tentar de novo" onPress={this.retry}/>
      <Button label={showDetails ? 'Ocultar detalhes' : 'Ver detalhes do erro'} kind="secondary"
        onPress={() => this.setState({ showDetails: !showDetails })}/>
      {showDetails && <Text selectable style={{ color: colors.text, fontSize: 14 }}>{String(error).slice(0, 300)}</Text>}
    </View>;
  }
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    PlusJakartaSans_400Regular: { uri: PlusJakartaSans_400Regular, display: FontDisplay.SWAP },
    PlusJakartaSans_600SemiBold: { uri: PlusJakartaSans_600SemiBold, display: FontDisplay.SWAP },
    PlusJakartaSans_700Bold: { uri: PlusJakartaSans_700Bold, display: FontDisplay.SWAP },
    SpaceGrotesk_600SemiBold: { uri: SpaceGrotesk_600SemiBold, display: FontDisplay.SWAP },
    SpaceGrotesk_700Bold: { uri: SpaceGrotesk_700Bold, display: FontDisplay.SWAP },
  });
  useEffect(() => {
    if (Platform.OS === 'web') document.getElementById('caos-carregando')?.remove();
  }, []);
  const ready = Platform.OS === 'web' || loaded || error;
  return <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppErrorBoundary>
        {ready ? <Shell><Slot /></Shell> : <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Animated.View entering={FadeInDown.duration(380).reduceMotion(ReduceMotion.System)}><LogoMark size={76}/></Animated.View>
        </View>}
      </AppErrorBoundary>
    </SafeAreaProvider>
  </GestureHandlerRootView>;
}
