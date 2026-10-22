import { useState, type ComponentProps } from 'react';
import { Pressable } from 'react-native';
import { colors } from '../../design/tokens';

export function NavPressable({ style, onFocus, onBlur, onPressIn, ...props }: ComponentProps<typeof Pressable>) {
  const [focused, setFocused] = useState(false);
  return <Pressable {...props}
    onFocus={event => { setFocused((event.nativeEvent.target as unknown as HTMLElement).matches(':focus-visible')); onFocus?.(event); }}
    onBlur={event => { setFocused(false); onBlur?.(event); }}
    onPressIn={event => { setFocused(false); onPressIn?.(event); }}
    style={state => [typeof style === 'function' ? style(state) : style, focused && { boxShadow: `0 0 0 2px ${colors.plate}, 0 0 0 4px ${colors.live}` }]}
  />;
}
