import { Check, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Txt } from '../components/ui';
import { impostorCategories } from '../games/impostor/words';

const popular = ['', 'Filmes', 'Comidas', 'Perguntas: onde?', 'Perguntas: com que idade?'];

export function ImpostorThemeSelect({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const featured = value && !popular.includes(value) ? [...popular, value] : popular;
  const options = expanded ? [...featured, ...impostorCategories.filter(theme => !featured.includes(theme))] : featured;

  return <View style={{ gap: 9 }}>
    <Txt variant="heading">{label}</Txt>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
      {options.map(theme => <Button key={theme} label={theme || 'Tema surpresa'} compact
        kind={theme === value ? 'primary' : 'secondary'} icon={theme === value ? Check : undefined}
        onPress={() => onChange(theme)}/>)}
    </View>
    <Button label={expanded ? 'Mostrar menos temas' : 'Ver todos os temas'} compact kind="ghost"
      icon={expanded ? ChevronUp : ChevronDown} onPress={() => setExpanded(!expanded)}
      style={{ alignSelf: 'flex-start' }}/>
  </View>;
}
