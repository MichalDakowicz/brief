import { colors } from '../design/tokens';
import { Text } from './Text';
import { useTextScale } from './DisplayPreferences';

export function ConfirmationBody({ body, names = [] }: { body: string; names?: string[] }) {
  const scale = useTextScale(); const large = scale > 1.1;
  const parts: { text: string; mono: boolean }[] = [];
  let remaining = body;
  while (remaining) {
    const found = names.filter(Boolean).map(name => ({ name, at: remaining.indexOf(name) })).filter(item => item.at >= 0).sort((a, b) => a.at - b.at)[0];
    if (!found) { parts.push({ text: remaining, mono: false }); break; }
    if (found.at) parts.push({ text: remaining.slice(0, found.at), mono: false });
    parts.push({ text: found.name, mono: true }); remaining = remaining.slice(found.at + found.name.length);
  }
  return <Text size={large ? 18 / scale : 14} color={colors.secondary} style={{ lineHeight: large ? 26.1 : 20.3 }}>{parts.map((part, index) => part.mono ? <Text key={index} mono size={large ? 17 / scale : 13}>{part.text}</Text> : part.text)}</Text>;
}
