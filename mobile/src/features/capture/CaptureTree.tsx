import Svg, { Path } from 'react-native-svg';
import { colors } from '../../design/tokens';

export function CaptureTree({ rows, scale }: { rows: { y: number; height: number }[]; scale: number }) {
  if (!rows.length) return null;
  const x = 8 * scale; const end = 18 * scale; const radius = 6 * scale;
  const centers = rows.map(row => row.y + 23 * scale);
  const last = centers[centers.length - 1]!;
  const spine = `M ${x} 0 V ${last - radius} Q ${x} ${last} ${x + radius} ${last} H ${end}`;
  const arms = centers.slice(0, -1).map(y => `M ${x} ${y} H ${end}`).join(' ');
  const bottom = rows[rows.length - 1]!;
  return <Svg pointerEvents="none" accessible={false} width={20 * scale} height={bottom.y + bottom.height + 8 * scale} style={{ position: 'absolute', left: 0, top: -8 * scale }}>
    <Path d={`${spine} ${arms}`} fill="none" stroke={colors.edge} strokeWidth={2 * scale} />
  </Svg>;
}
