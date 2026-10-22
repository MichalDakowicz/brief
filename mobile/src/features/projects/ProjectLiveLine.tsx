import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Chat } from '../../lib/model';
import { colors } from '../../design/tokens';
import { Text } from '../../ui/Text';
import { Icon } from '../../ui/Icon';

export function ProjectLiveLine({ chats, open }: { chats: Chat[]; open: (chat: Chat) => void }) {
  const [index, setIndex] = useState(0);
  useEffect(() => { if (chats.length < 2) return; const timer = setInterval(() => setIndex(value => value + 1), 3200); return () => clearInterval(timer); }, [chats.length]);
  const chat = chats[index % chats.length]; if (!chat) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${chat.agent}, ${chat.step ?? 'on it'}`} onPress={() => open(chat)} style={{ minHeight: 36, borderBottomWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="play" size={14} color={colors.live} /><Text mono size={12} style={{ flex: 1 }} accessibilityLiveRegion="polite">{chat.agent} · {chat.step ?? 'on it'}</Text>{chats.length > 1 && <View><Text mono muted size={11}>{index % chats.length + 1}/{chats.length}</Text></View>}</Pressable>;
}
