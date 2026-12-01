import { useId } from 'react';
import { Platform, View } from 'react-native';
import { Select, Txt } from '../components/ui';
import { impostorCategories } from '../games/impostor/words';
import { colors, fonts } from '../theme';

const themes = [
  { label: 'Sortear entre todos', value: '' },
  ...impostorCategories.map(theme => ({ label: theme, value: theme })),
];

export function ImpostorThemeSelect({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  if (Platform.OS !== 'web') return <Select label={label} values={themes} value={value} onChange={onChange}/>;

  return <View style={{ gap: 8 }}>
    <label htmlFor={id}><Txt variant="small" color={colors.text}>{label}</Txt></label>
    <select id={id} value={value} onChange={event => onChange(event.currentTarget.value)}
      style={{
        boxSizing: 'border-box', width: '100%', minHeight: 48, padding: '10px 12px',
        border: '1px solid ' + colors.border, borderRadius: 9, color: colors.text,
        backgroundColor: colors.raised, colorScheme: 'dark',
        fontFamily: fonts.strong + ', system-ui, sans-serif', fontSize: 16,
      }}>
      {themes.map(theme => <option key={theme.value} value={theme.value}>{theme.label}</option>)}
    </select>
  </View>;
}
