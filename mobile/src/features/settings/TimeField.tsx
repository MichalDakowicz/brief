import { useState } from 'react';
import { View } from 'react-native';
import { Field } from '../../ui/Field';
import { Text } from '../../ui/Text';
import { colors } from '../../design/tokens';

export function TimeField({ label, value, save }: { label: string; value: string; save: (value: string) => void }) {
  const [draft, setDraft] = useState(value); const [error, setError] = useState(false);
  return <View style={{ gap: 6 }}><Field accessibilityLabel={label} placeholder="hh:mm" value={draft} onChangeText={setDraft} keyboardType="numbers-and-punctuation" maxLength={5} onBlur={() => { const valid = /^([01]\d|2[0-3]):[0-5]\d$/.test(draft); setError(!valid); if (valid) save(draft); }} style={error ? { borderColor: colors.rose } : undefined} />{error && <Text size={13} color={colors.rose}>use hh:mm, 00:00 to 23:59</Text>}</View>;
}
