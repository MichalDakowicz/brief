import { useState } from 'react';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { checked, supabase } from '../../lib/supabase';
import { IconButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
export function PairPC({ onCancel, onPaired }: { onCancel?: () => void; onPaired: () => void }) {
  const store = useStore(),
    ui = useUI(),
    [code, setCode] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const pair = async (value: string) => {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    setError('');
    try {
      if (store.preview) throw new Error('pairing needs a real Brief account');
      await checked(supabase.rpc('pair_pc', { p_code: value }));
      await store.refresh();
      onPaired();
      ui.toast('pc paired');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="desk-pair-page">
      <header className="page-heading">
        <h1>desk</h1>
        {onCancel && <IconButton name="close" label="cancel pairing" onClick={onCancel} />}
      </header>
      <div className="pair-hero">
        <div className="pair-art">
          <Icon name="desk" size={34} />
        </div>
        <h2>pair with your pc</h2>
        <p>open brief on the pc, choose this pc in its tray, then pair. type the six characters it shows.</p>
        <div className={'code-boxes ' + (error ? 'invalid' : '')}>
          <input
            aria-label="six character pairing code"
            autoComplete="one-time-code"
            autoFocus
            maxLength={7}
            disabled={busy}
            value={code}
            onChange={(e) => {
              const value = e.target.value
                .toUpperCase()
                .replace(/[^A-Z2-9]/g, '')
                .slice(0, 6);
              setCode(value);
              if (value.length === 6) void pair(value);
            }}
          />
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={i === 3 ? 'code-gap' : ''}>
              {code[i] ?? ''}
            </span>
          ))}
        </div>
        <p className="mono muted">{busy ? 'pairing…' : 'it pairs as the last one goes in'}</p>
        {error && (
          <p className="rose" role="alert">
            {error}
          </p>
        )}
        <p className="mono muted">no brief on the pc yet? get it for windows, mac or linux ›</p>
      </div>
    </div>
  );
}
