import { View } from 'react-native';
import { colors } from '../design/tokens';
import { ToastActionButton } from './ToastActionButton';
import type { ToastEntry, ToastAction } from './toastQueue';

export function ToastButtons({ toast, hint, action, pause }: { toast: ToastEntry; hint: (label: string) => void; action: (action: ToastAction) => void; pause: (value: boolean) => void }) {
  return <View style={{ flexDirection: 'row' }}>
    {toast.undo && <ToastActionButton label="undo" name="undo" fill={colors.live} ink={colors.ground} run={() => action('undo')} hint={hint} pause={pause} />}
    {toast.answer && <ToastActionButton label="answer in the chat" name="chats" fill={colors.amber} ink={colors.ground} run={() => action('answer')} hint={hint} pause={pause} />}
    {toast.retry && <ToastActionButton label="retry" glyph="retry" run={() => action('retry')} hint={hint} pause={pause} />}
    {toast.tone === 'update' && <><ToastActionButton label="release notes" glyph="notes" run={() => action('notes')} hint={hint} pause={pause} /><ToastActionButton label="later" name="clock" fill="transparent" ink={colors.muted} run={() => action('later')} hint={hint} pause={pause} /></>}
  </View>;
}
