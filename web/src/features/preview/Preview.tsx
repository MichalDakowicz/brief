import { useState } from 'react';
import { safeExternal } from '@brief/core';
import { useNavigation } from '../../navigation/Navigation';
import { Button } from '../../ui/Button';
export function Preview({ url = '' }: { url?: string }) {
  const nav = useNavigation(),
    [address, setAddress] = useState(url),
    [revision, setRevision] = useState(0),
    safe = safeExternal(url),
    allowed = safe && new URL(safe).origin !== location.origin;
  return (
    <div className="preview-page">
      <form
        className="preview-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          const target = safeExternal(address);
          if (target && new URL(target).origin !== location.origin)
            nav.open('/preview?url=' + encodeURIComponent(target), new URL(target).host);
        }}
      >
        <input
          type="url"
          required
          aria-label="preview URL"
          placeholder="https://…"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        <Button type="submit">open</Button>
        {allowed && (
          <Button onClick={() => setRevision((n) => n + 1)} aria-label="reload preview">
            reload
          </Button>
        )}
      </form>
      {allowed ? (
        <>
          <p className="preview-note mono muted">
            {new URL(safe).host} ·{' '}
            <a href={safe} target="_blank" rel="noreferrer">
              open in browser ↗
            </a>
          </p>
          <iframe
            key={safe + ':' + revision}
            title={'preview ' + new URL(safe).host}
            src={safe}
            sandbox="allow-scripts allow-forms"
            referrerPolicy="no-referrer"
          />
        </>
      ) : (
        <div className="empty-state">
          <h2>preview beside your work</h2>
          <p>Enter a preview URL. Sites that block embedding can open in your browser.</p>
        </div>
      )}
    </div>
  );
}
