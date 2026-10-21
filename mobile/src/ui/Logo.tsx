import { useEffect, useState } from 'react';
import { Text as NativeText, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { colors, fonts } from '../design/tokens';
import { useReducedMotion } from './useReducedMotion';
import { logoFrame } from './logoTimeline';

export function Logo({ animate = false, waiting = false, size = 60, elapsed, short = false, markOnly = false }: { animate?: boolean; waiting?: boolean; size?: number; elapsed?: number; short?: boolean; markOnly?: boolean }) {
  const reduced = useReducedMotion();
  const [clock, setClock] = useState(0);
  useEffect(() => {
    if (reduced || markOnly || elapsed !== undefined) return;
    const start = Date.now(); const timer = setInterval(() => setClock(Date.now() - start), animate ? 32 : 100);
    return () => clearInterval(timer);
  }, [animate, elapsed, markOnly, reduced]);
  const ms = elapsed ?? clock;
  const frame = logoFrame(reduced || !animate ? 7000 : ms, short);
  const typing = animate && !reduced && !short && ms < 6520;
  const blink = reduced ? true : typing ? ms >= 3400 && (ms < 4420 || ms >= 4951 && ms < 5480 || ms >= 6011 && ms < 6489) : Math.floor(ms / (waiting ? 265 : 530)) % 2 === 0;
  const wordSize = size * .56;
  const count = frame.letters;
  const wordStyle = { fontFamily: fonts.monoMedium, fontSize: wordSize, color: colors.text, letterSpacing: -.03 * wordSize, lineHeight: wordSize * 1.3, includeFontPadding: false };
  const cursorGap = wordSize * .1; const cursorWidth = wordSize * .05;
  return <View accessible={!markOnly} accessibilityLabel="brief" style={{ flexDirection: 'row', alignItems: 'center', gap: size * 14 / 60, overflow: 'visible' }}>
    <View style={{ width: size, height: size, overflow: 'visible' }}>
    {/* Native SVG clips to its viewport even when the parent allows overflow. */}
    <Svg width={size * 1.4} height={size * 1.6} viewBox="-24 -36 168 192" style={{ position: 'absolute', left: -size * .2, top: -size * .3, overflow: 'visible' }} fill="none" stroke={colors.text} strokeWidth={9} strokeLinecap="butt">
      {frame.whole ? <Path d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V12H84" strokeLinejoin="miter" strokeDasharray={474} strokeDashoffset={474 * (1 - frame.draw)} /> : <>
        <Path d="M84 12H20A8 8 0 0 0 12 20V100A8 8 0 0 0 20 108H100A8 8 0 0 0 108 100V36" strokeLinejoin="round" />
        <G transform={`translate(${frame.x} ${frame.y})`}><Path d="M84 12H108V36" transform={`rotate(${frame.angle} 108 12)`} stroke={frame.cornerLime ? colors.live : colors.text} strokeLinejoin="miter" /></G>
      </>}
      {frame.cursorVisible && <Path d="M62 79H88" stroke={frame.cursorLime ? colors.live : colors.text} strokeDasharray={26} strokeDashoffset={26 * (1 - frame.cursor)} />}
    </Svg>
    </View>
    {!markOnly && <View style={{ position: 'relative', paddingRight: cursorGap + cursorWidth, overflow: 'visible' }}>
      <NativeText allowFontScaling={false} style={[wordStyle, { opacity: 0 }]}>brief</NativeText>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' }}>
        <NativeText allowFontScaling={false} style={wordStyle}>{'brief'.slice(0, count)}</NativeText>
        <View style={{ width: cursorWidth, height: wordSize * .92, marginLeft: cursorGap, backgroundColor: colors.live, opacity: blink && (!typing || ms >= 3400) ? 1 : 0 }} />
      </View>
    </View>}
  </View>;
}
