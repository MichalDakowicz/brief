import { useRef, type ComponentRef } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { useTextScale } from './DisplayPreferences';
import { ConfirmationBody } from './ConfirmationBody';
import type { ConfirmationEntry } from './confirmationState';

export function ConfirmSheet({ entry, answer, close }: { entry: ConfirmationEntry; answer: (id: number, value: boolean) => void; close: (id: number) => void }) {
  const keep = useRef<ComponentRef<typeof View>>(null);
  const { fontScale, width } = useWindowDimensions(); const scale = useTextScale();
  const stacked = scale > 1.1 || fontScale * scale > 1.1 || width < 320;
  const disabled = entry.answer !== undefined;
  return <Sheet title={entry.title} confirmation dismiss={disabled} initialFocus={keep} onDismissStart={() => answer(entry.id, false)} onClose={() => close(entry.id)}>
    <ConfirmationBody body={entry.body} names={entry.names} />
    <View style={{ flexDirection: stacked ? 'column-reverse' : 'row', gap: 10, marginTop: 20 }}>
      <Button quietInitialFocus ref={keep} label={entry.keep ?? 'keep'} disabled={disabled} confirmation onPress={() => answer(entry.id, false)} style={{ flex: stacked ? undefined : 1 }} />
      <Button label={entry.action ?? 'drop'} disabled={disabled} confirmation tone={entry.signout ? 'signout' : 'danger'} onPress={() => answer(entry.id, true)} style={{ flex: stacked ? undefined : 1 }} />
    </View>
  </Sheet>;
}
