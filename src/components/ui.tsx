import { useRouter } from 'expo-router';
import { ArrowLeft, Check, X, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View, type PressableStateCallbackType, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, fonts } from '../theme';

export type PointerState = PressableStateCallbackType & { hovered?: boolean; focused?: boolean };

const typeStyles = StyleSheet.create({
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.text },
  small: { fontFamily: fonts.strong, fontSize: 12, lineHeight: 18, color: colors.muted },
  muted: { fontFamily: fonts.body, fontSize: 14, lineHeight: 23, color: colors.muted },
  heading: { fontFamily: fonts.heading, fontSize: 29, lineHeight: 34, letterSpacing: -1.1, color: colors.text },
  display: { fontFamily: fonts.heading, fontSize: 46, lineHeight: 49, letterSpacing: -2.2, color: colors.text },
  label: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, letterSpacing: 1.4, color: colors.muted },
});

export function Txt({ children, variant = 'body', color, style }: { children: ReactNode; variant?: keyof typeof typeStyles; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole={variant === 'heading' || variant === 'display' ? 'header' : undefined} style={[typeStyles[variant], color ? { color } : undefined, style]}>{children}</Text>;
}

export function Page({ children, maxWidth = 1240 }: { children: ReactNode; maxWidth?: number }) {
  const { width } = useWindowDimensions();
  return <View style={{ width: '100%', maxWidth, alignSelf: 'center', paddingHorizontal: width < 560 ? 20 : 38, paddingTop: width < 560 ? 22 : 33, paddingBottom: 54, gap: 24 }}>{children}</View>;
}

export function Button({ label, onPress, icon: Icon, kind = 'primary', disabled, compact, style }: {
  label: string; onPress: () => void; icon?: LucideIcon; kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean; compact?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const foreground = kind === 'primary' ? colors.onPrimary : kind === 'danger' ? colors.error : colors.text;
  const background = kind === 'primary' ? colors.primary : kind === 'ghost' ? 'transparent' : colors.raised;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed, hovered }: PointerState) => [
        styles.button,
        { backgroundColor: background, borderColor: kind === 'primary' ? colors.primary : kind === 'ghost' ? 'transparent' : colors.border },
        compact && { paddingHorizontal: 13, minHeight: 39 },
        (pressed || hovered) && { opacity: .83 },
        disabled && { opacity: .40 },
        style,
      ]}>
      {Icon && <Icon size={compact ? 15 : 18} color={foreground} strokeWidth={2.4} />}
      <Txt color={foreground} style={{ fontFamily: fonts.bold, fontSize: compact ? 12 : 14 }}>{label}</Txt>
    </Pressable>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Back({ label = 'Voltar', onPress }: { label?: string; onPress?: () => void }) {
  const router = useRouter();
  return <Pressable accessibilityRole="button" onPress={onPress ?? (() => router.canGoBack() ? router.back() : router.replace('/'))}
    style={({ pressed, hovered }: PointerState) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4, opacity: pressed || hovered ? .65 : 1 })}>
      <ArrowLeft size={17} color={colors.muted} /><Txt variant="small">{label}</Txt>
    </Pressable>;
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  return <View style={{ gap: 7 }}>
    {label && <Txt variant="small" color={colors.text}>{label}</Txt>}
    <TextInput accessibilityLabel={props.accessibilityLabel ?? label ?? props.placeholder} placeholderTextColor={colors.quiet}
      selectionColor={colors.primary} maxLength={160} {...props} style={[styles.input, props.multiline && { minHeight: 92, textAlignVertical: 'top' }, style]} />
  </View>;
}

export function Tag({ label, color = colors.primary }: { label: string; color?: string }) {
  return <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: color + '48', backgroundColor: color + '13', borderRadius: 5 }}>
    <Txt variant="label" color={color} style={{ fontSize: 10, letterSpacing: .7, lineHeight: 15 }}>{label}</Txt>
  </View>;
}

const avatarColors = ['#51E5CB', '#FBCB68', '#FF8275', '#91C8FF', '#DDF270', '#FCA354', '#9BE8B1', '#FFC196', '#72D5F6', '#E6DFB0', '#A8DA76', '#70BDA6'];

export function Avatar({ index, size = 38 }: { index: number; size?: number }) {
  const color = avatarColors[Math.abs(index) % avatarColors.length] ?? avatarColors[0];
  return <View style={{ width: size, height: size, backgroundColor: color, borderRadius: size * .29, justifyContent: 'center', alignItems: 'center' }}>
    <Svg width={size * .7} height={size * .7} viewBox="0 0 30 30">
      <Path d={['M4 18 7 7 14 11 22 7 26 18 23 26 7 26Z', 'M4 16a11 11 0 1 1 22 0v4l-5 6H9l-5-6Z', 'M15 3 28 16 22 27H8L2 16Z'][Math.abs(index) % 3]} fill="#15362C"/>
      <Circle cx="11" cy="17" r="1.45" fill={color}/><Circle cx="19" cy="17" r="1.45" fill={color}/>
      <Path d={index % 2 ? 'M12 21q3 4 6 0' : 'M13 22h4'} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round"/>
    </Svg>
  </View>;
}

export function Sheet({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <Modal visible transparent onRequestClose={onClose} animationType="fade">
    <View accessibilityViewIsModal style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#080E0CD0' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} style={{ flex: 1 }}/>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 14, paddingBottom: 18 }}>
        <Panel>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Txt variant="heading">{title}</Txt><Button label="Fechar" onPress={onClose} icon={X} kind="ghost" compact/>
          </View>
          {children}
        </Panel>
      </View>
    </View>
  </Modal>;
}

export function Toast({ message, warning = false }: { message: string; warning?: boolean }) {
  const tint = warning ? colors.gold : colors.primary;
  return <View accessibilityLiveRegion="polite" style={{ alignSelf: 'flex-start', paddingHorizontal: 11, paddingVertical: 8, backgroundColor: tint + '1A', borderColor: tint + '45', borderWidth: 1, borderRadius: 7 }}>
    <Txt variant="small" color={tint}>{message}</Txt>
  </View>;
}

export function Select({ label, values, value, onChange }: { label: string; values: { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  return <View style={{ gap: 9 }}>
    <Txt variant="small" color={colors.text}>{label}</Txt>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      {values.map(option => <Button key={option.value} label={option.label} compact kind={option.value === value ? 'primary' : 'secondary'}
        icon={option.value === value ? Check : undefined} onPress={() => onChange(option.value)} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 17, paddingVertical: 7, borderRadius: 9, borderWidth: 1, gap: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  panel: { padding: 21, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: colors.surface, gap: 14 },
  input: { color: colors.text, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 9, padding: 13, fontFamily: fonts.body, fontSize: 15, minHeight: 48 },
});
