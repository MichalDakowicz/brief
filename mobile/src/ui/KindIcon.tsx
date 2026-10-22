import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { Kind } from '../lib/model';
import { colors } from '../design/tokens';

// Geometry from the approved R22 file-it board.
export function KindIcon({ kind, size=18, color=colors.muted }: { kind:Kind; size?:number; color?:string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {kind==='glitch' && <Path d="M3 12h4.5l2-5 4 10 2-5H21"/>}
    {kind==='removal' && <><Circle cx={12} cy={12} r={8.5}/><Path d="M8 12h8"/></>}
    {kind==='idea' && <><Path d="M9.5 18h5M10.5 21h3"/><Path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z"/></>}
    {kind==='question' && <><Circle cx={12} cy={12} r={8.5}/><Path d="M9.6 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"/></>}
    {kind==='research' && <><Circle cx={11} cy={11} r={6.5}/><Path d="M16 16l4.5 4.5"/></>}
    {kind==='copy' && <Path d="M5 6h14M12 6v13M9 19h6"/>}
    {kind==='design' && <><Circle cx={8} cy={8} r={4}/><Rect x={12} y={12} width={8} height={8} rx={2}/></>}
  </Svg>;
}
