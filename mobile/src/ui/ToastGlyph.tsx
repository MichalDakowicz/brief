import Svg, { Circle, Path } from 'react-native-svg';

export function ToastGlyph({ kind, color }: { kind: 'retry' | 'error' | 'question' | 'update' | 'notes'; color: string }) {
  return <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {kind === 'notes' ? <><Path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><Path d="M14 3v5h5M9 13h6M9 17h4" /></> : kind === 'retry' ? <><Path d="M20.5 12a8.5 8.5 0 1 1-2.5-6l2.5 2.5" /><Path d="M20.5 3.5V8.5h-5" /></> : <><Circle cx="12" cy="12" r="8.5" /><Path d={kind === 'error' ? 'M12 7.5v5.5M12 16.5h.01' : kind === 'question' ? 'M9.6 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01' : 'M12 16V8.5M8.8 11.5L12 8.3l3.2 3.2'} /></>}
  </Svg>;
}

