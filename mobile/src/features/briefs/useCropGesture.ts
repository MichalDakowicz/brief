import { useLayoutEffect, useMemo, useRef } from 'react';
import { PanResponder } from 'react-native';
import { cropCornerAt, moveCrop, resizeCrop, type CropCorner, type CropRect } from '../../lib/pictureCrop';

export function useCropGesture(rect: CropRect, bounds: CropRect, aspect: number | null, disabled: boolean, onChange: (rect: CropRect) => void) {
  const current = useRef({ rect, bounds, aspect, disabled, onChange });
  const start = useRef<{ rect: CropRect; corner?: CropCorner } | null>(null);
  useLayoutEffect(() => { current.current = { rect, bounds, aspect, disabled, onChange }; }, [rect, bounds, aspect, disabled, onChange]);
  // PanResponder stores these callbacks; refs are only read when a touch arrives.
  // eslint-disable-next-line react-hooks/refs
  return useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !current.current.disabled,
    onMoveShouldSetPanResponder: () => !current.current.disabled,
    onPanResponderTerminationRequest: () => false,
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: event => {
      const crop = current.current.rect;
      // The touch surface includes the photo's 30 px side and 22 px vertical gutters.
      const corner = cropCornerAt(crop, { x: event.nativeEvent.locationX - 30, y: event.nativeEvent.locationY - 22 });
      start.current = { rect: crop, corner };
    },
    onPanResponderMove: (_, gesture) => {
      const origin = start.current; const config = current.current;
      if (!origin || config.disabled) return;
      config.onChange(origin.corner ? resizeCrop(origin.rect, config.bounds, origin.corner, gesture.dx, gesture.dy, config.aspect) : moveCrop(origin.rect, config.bounds, gesture.dx, gesture.dy));
    },
    onPanResponderRelease: () => { start.current = null; },
    onPanResponderTerminate: () => { start.current = null; },
  }).panHandlers, []);
}
