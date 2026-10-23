import { useState } from 'react';
import { kinds, type Kind } from '@brief/core';
import { useStore } from '../../data/Store';
import { useUI } from '../../ui/UI';
import { Button } from '../../ui/Button';
export function Recipes() {
  const store = useStore(),
    ui = useUI(),
    [kind, setKind] = useState<Kind>('glitch'),
    [instruction, setInstruction] = useState(
      String(store.data.recipes.find((r) => r.kind === 'glitch')?.instruction ?? ''),
    ),
    [rule, setRule] = useState('');
  return (
    <>
      <h2 className="section-label">recipes</h2>
      <div className="chips">
        {kinds.map((k) => (
          <button
            key={k}
            className={'chip ' + (kind === k ? 'picked' : '')}
            onClick={() => {
              setKind(k);
              setInstruction(String(store.data.recipes.find((r) => r.kind === k)?.instruction ?? ''));
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <label className="field-label">
        what the agent does with this kind
        <textarea rows={6} value={instruction} onChange={(e) => setInstruction(e.target.value)} />
      </label>
      <Button
        tone="live"
        onClick={() => {
          const old = store.data.recipes.find((r) => r.kind === kind);
          void store
            .mutate('recipes', old ? 'update' : 'upsert', {
              id: old?.id ?? crypto.randomUUID(),
              kind,
              instruction,
            })
            .then(() => ui.toast('recipe saved'))
            .catch(ui.report);
        }}
      >
        save recipe
      </Button>
      <h2 className="section-label">rules</h2>
      {store.data.rules.map((r) => (
        <div className="rule-row" key={String(r.id)}>
          <p>{String(r.text)}</p>
          <Button
            icon="drop"
            aria-label="drop rule"
            onClick={() =>
              void store
                .defer([{ table: 'rules', verb: 'delete', row: { id: r.id } }])
                .then((undo) => ui.toast('rule dropped', undo))
                .catch(ui.report)
            }
          />
        </div>
      ))}
      <label className="field-label">
        a new rule
        <textarea rows={3} value={rule} onChange={(e) => setRule(e.target.value)} />
      </label>
      <Button
        disabled={!rule.trim()}
        onClick={() => {
          void ui
            .confirm('add this rule?', '+ ' + rule.trim(), 'add rule')
            .then(async (ok) => {
              if (ok) {
                await store.mutate('rules', 'upsert', {
                  id: crypto.randomUUID(),
                  text: rule.trim(),
                });
                setRule('');
                ui.toast('rule saved · the pc applies it after review');
              }
            })
            .catch(ui.report);
        }}
      >
        review rule
      </Button>
    </>
  );
}
