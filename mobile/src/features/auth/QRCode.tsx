import makeQR from 'qrcode-generator';
import Svg, { Path, Rect } from 'react-native-svg';
import { useMemo } from 'react';

export function QRCode({ value }: { value: string }) {
  const qr = useMemo(() => { const code = makeQR(0, 'M'); code.addData(value); code.make(); return code; }, [value]);
  const count = qr.getModuleCount(); let path = '';
  for (let row=0;row<count;row++) for (let col=0;col<count;col++) if (qr.isDark(row,col)) path += `M${col+4} ${row+4}h1v1h-1z`;
  return <Svg width={260} height={260} viewBox={`0 0 ${count+8} ${count+8}`} accessibilityLabel="device sign-in code"><Rect width={count+8} height={count+8} fill="white" /><Path d={path} fill="#0E0F11" /></Svg>;
}
