import { colors } from '../design/tokens';
import { Text } from './Text';
import type { ToastEntry } from './toastQueue';

export function ToastMessage({ toast, onDismiss }: { toast: ToastEntry; onDismiss: () => void }) {
  const names = toast.names?.filter(Boolean) ?? [];
  const parts: { text: string; mono: boolean }[] = [];
  let remaining = toast.text;
  while (remaining) {
    const found = names.map(name => ({ name, at: remaining.indexOf(name) })).filter(item => item.at >= 0).sort((a, b) => a.at - b.at)[0];
    if (!found) { parts.push({ text: remaining, mono: false }); break; }
    if (found.at) parts.push({ text: remaining.slice(0, found.at), mono: false });
    parts.push({ text: found.name, mono: true }); remaining = remaining.slice(found.at + found.name.length);
  }
  return <Text size={14} accessibilityActions={[{ name: 'dismiss', label: 'dismiss' }]} onAccessibilityAction={event => { if (event.nativeEvent.actionName === 'dismiss') onDismiss(); }} style={{ flex: 1, paddingVertical: 8 }}>{parts.map((part, index) => part.mono ? <Text key={index} mono size={13} color={colors.secondary}>{part.text}</Text> : part.text)}</Text>;
}

