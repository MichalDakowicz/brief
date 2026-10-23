import { useEffect } from 'react';
import { useStore } from './Store';
import { useDraft } from '../lib/useDraft';
import type { Row } from '@brief/core';
export function Preferences() {
  const store = useStore(),
    [local] = useDraft<Row>('brief-web:preferences', {}),
    prefs = store.data.user_settings[0]?.preferences;
  useEffect(() => {
    document.documentElement.dataset.motion = String(local.motion ?? 'as the system');
    document.documentElement.dataset.density = String(prefs?.rowDensity ?? 'roomy');
    document.documentElement.dataset.textSize = String(prefs?.textSize ?? 'normal');
    document.documentElement.dataset.glyphs = String(prefs?.kindGlyphs ?? true);
  }, [local, prefs]);
  return null;
}
