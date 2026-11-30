import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Select, Txt } from '../components/ui';
import { impostorCategories } from '../games/impostor/words';

const themes = [
  { label: 'Sortear entre todos', value: '' },
  ...impostorCategories.map(theme => ({ label: theme, value: theme })),
];

export function ImpostorThemeSelect({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const selected = themes.find(theme => theme.value === value) ?? themes[0];

  return <View style={{ gap: 8 }}>
    <Txt variant="small">{label}</Txt>
    <Button label={selected.label} kind="secondary" icon={expanded ? ChevronUp : ChevronDown} onPress={() => setExpanded(!expanded)}/>
    {expanded && <Select label="Escolha um tema" value={selected.value} values={themes} onChange={theme => {
      onChange(theme);
      setExpanded(false);
    }}/>}
  </View>;
}
