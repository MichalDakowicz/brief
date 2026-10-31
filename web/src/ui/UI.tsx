import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { Button, IconButton } from './Button';
import { ContextMenu } from './ContextMenu';
import type { Toast, Dialog, Menu, UIValue } from './types';
import { useFilingPlacement } from './useFilingPlacement';
export type { MenuItem } from './types';
type Layer = { id: string; dialog: Dialog; restore: HTMLElement | null; resolve?: (answer: boolean) => void };
const Context = createContext<UIValue | null>(null);
const controls = (root: HTMLElement | null) =>
  [
    ...(root?.querySelectorAll<HTMLElement>(
      'button:not(:disabled),input:not(:disabled):not([type="hidden"]),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"],[contenteditable="true"]',
    ) ?? []),
  ].filter((node) => node.getClientRects().length && !node.closest('[inert]'));
export function UI({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]),
    [layers, setLayers] = useState<Layer[]>([]),
    [menu, setMenu] = useState<(Menu & { id: string }) | null>(null),
    menuRestore = useRef<HTMLElement | null>(null),
    focusedLayers = useRef(new Set<string>()),
    timers = useRef<ReturnType<typeof setTimeout>[]>([]),
    layer = layers.at(-1),
    dialog = layer?.dialog;
  const root = useFilingPlacement(layer?.dialog.variant === 'filing', layer?.restore ?? null);
  const current = useRef({ layer, menu });
  const contextTarget = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    current.current = { layer, menu };
    for (const id of focusedLayers.current)
      if (!layers.some((entry) => entry.id === id)) focusedLayers.current.delete(id);
  }, [layer, menu, layers]);
  const restoreFocus = (target: HTMLElement | null) =>
    requestAnimationFrame(() => {
      if (target?.isConnected && !target.closest('[inert]')) target.focus();
      else
        (
          controls(root.current)[0] ??
          document.querySelector<HTMLElement>('.pane.focused .inbox-row[tabindex="0"]') ??
          document.querySelector<HTMLElement>('.pane.focused [role="tab"]')
        )?.focus();
    });
  const closeMenu = () => {
    setMenu(null);
    restoreFocus(menuRestore.current);
  };
  const closeDialog = (answer = false) => {
    const active = current.current.layer;
    active?.resolve?.(answer);
    setLayers((old) => old.slice(0, -1));
    restoreFocus(active?.restore ?? null);
  };
  const close = () => {
    if (current.current.menu) closeMenu();
    else closeDialog();
  };
  const toast = (text: string, undo?: () => void, error = false) => {
    const id = crypto.randomUUID();
    setToasts((old) => [...old, { id, text, undo, error }].slice(-3));
    timers.current.push(setTimeout(() => setToasts((old) => old.filter((t) => t.id !== id)), undo ? 5000 : 4500));
  };
  const report = (e: unknown) => toast(e instanceof Error ? e.message : String(e), undefined, true);
  const showDialog = (d: Dialog, resolve?: Layer['resolve']) => {
    setMenu(null);
    const target = document.activeElement?.closest('[role="menu"]')
      ? menuRestore.current
      : (document.activeElement as HTMLElement);
    setLayers((old) => [...old, { id: crypto.randomUUID(), dialog: d, restore: target, resolve }]);
  };
  const value: UIValue = {
    toast,
    report,
    close,
    dialog: (d) => {
      if (d) showDialog(d);
      else closeDialog();
    },
    menu: (title, items, point) => {
      menuRestore.current = contextTarget.current ?? (document.activeElement as HTMLElement);
      contextTarget.current = null;
      const box = menuRestore.current?.getBoundingClientRect();
      setMenu({
        id: crypto.randomUUID(),
        title,
        detail: point?.detail,
        variant: point?.variant,
        items,
        x: point?.x ?? box?.left ?? innerWidth / 2,
        y: point?.y ?? (box ? box.bottom + 6 : innerHeight / 3),
      });
    },
    confirm: (title, body, action = 'drop') =>
      new Promise((resolve) => {
        const target = document.activeElement?.closest('[role="menu"]')
          ? menuRestore.current
          : (document.activeElement as HTMLElement);
        const finish = (answer: boolean) => {
          resolve(answer);
          setLayers((old) => old.slice(0, -1));
          restoreFocus(target);
        };
        showDialog(
          {
            title,
            body: (
              <>
                <p className="secondary">{body}</p>
                <div className="dialog-actions">
                  <Button onClick={() => finish(false)}>
                    <span data-initial-focus>keep it</span> <kbd>esc</kbd>
                  </Button>
                  <Button tone="danger" onClick={() => finish(true)}>
                    {action}
                  </Button>
                </div>
              </>
            ),
          },
          resolve,
        );
      }),
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('[data-nested-dialog]')) return;
      if (menu) return; // Menu owns its keyboard and Escape returns one level.
      if (dialog) {
        if (
          e.key === 'Escape' &&
          (root.current?.querySelector('[data-dialog-busy="true"]') ||
            (e.target as HTMLElement).closest('[data-escape-step="true"]'))
        )
          return;
        if (e.key === 'Escape' && !dialog.dirty) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeDialog();
        }
        if (e.key === 'Tab') {
          const nodes = controls(root.current),
            first = nodes[0],
            last = nodes.at(-1);
          if (
            !nodes.includes(document.activeElement as HTMLElement) ||
            (e.shiftKey && document.activeElement === first) ||
            (!e.shiftKey && document.activeElement === last)
          ) {
            e.preventDefault();
            (e.shiftKey ? last : first)?.focus();
          }
        }
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key === 'z' &&
        !(e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]'))
      ) {
        const last = toasts.filter((t) => t.undo).at(-1);
        if (last) {
          e.preventDefault();
          last.undo?.();
          setToasts((old) => old.filter((t) => t.id !== last.id));
        }
      }
    };
    document.addEventListener('keydown', handler, true);
    return () => document.removeEventListener('keydown', handler, true);
  });
  useEffect(() => {
    if (!layer || menu || focusedLayers.current.has(layer.id)) return;
    focusedLayers.current.add(layer.id);
    const frame = requestAnimationFrame(() => {
      const initial =
        root.current?.querySelector<HTMLElement>('[data-initial-focus]')?.closest<HTMLElement>('button') ??
        root.current?.querySelector<HTMLElement>(
          '[autofocus],[contenteditable="true"],input:not([type="hidden"]),textarea',
        ) ??
        controls(root.current)[0];
      initial?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [layer, menu, root]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!menu) return;
    const target =
      menuRestore.current?.closest<HTMLElement>(
        '[data-brief-id],.project-tile,.message,.folder-tab,.thread-line,.command-tile,.chat-list-row',
      ) ?? menuRestore.current;
    target?.setAttribute('data-menu-target', 'true');
    return () => target?.removeAttribute('data-menu-target');
  }, [menu]);
  return (
    <Context.Provider value={value}>
      <div
        className="ui-surface"
        inert={!!dialog}
        onContextMenuCapture={(e) => {
          const target = e.target as HTMLElement;
          contextTarget.current = target.closest('input,textarea,[contenteditable]')
            ? null
            : (target.closest<HTMLElement>('button,a,[tabindex]') ??
              target
                .closest<HTMLElement>(
                  '[data-brief-id],.project-tile,.message,.folder-tab,.thread-line,.command-tile,.chat-list-row',
                )
                ?.querySelector<HTMLElement>('button,a,[tabindex]') ??
              target);
          queueMicrotask(() => {
            contextTarget.current = null;
          });
        }}
      >
        {children}
      </div>
      {createPortal(
        <>
          {layers.map((entry, i) => (
            <div
              key={entry.id}
              className={'backdrop ' + (entry.dialog.variant === 'filing' ? 'filing-backdrop' : '')}
              inert={i !== layers.length - 1}
              style={{ zIndex: 100 + i }}
              onPointerDown={(e) => {
                if (
                  e.target === e.currentTarget &&
                  i === layers.length - 1 &&
                  entry.dialog.variant &&
                  !root.current?.querySelector('[data-dialog-busy="true"]')
                )
                  closeDialog();
              }}
            >
              <div
                className={
                  'dialog ' +
                  (entry.dialog.wide ? 'wide ' : '') +
                  (entry.dialog.variant ? entry.dialog.variant + '-sheet' : '')
                }
                role="dialog"
                aria-modal={i === layers.length - 1}
                aria-labelledby={'dialog-' + entry.id}
                ref={i === layers.length - 1 ? root : undefined}
              >
                <header>
                  <h2 id={'dialog-' + entry.id}>{entry.dialog.title}</h2>
                  <IconButton
                    name="close"
                    label="close dialog"
                    onClick={() => {
                      if (!root.current?.querySelector('[data-dialog-busy="true"]')) closeDialog();
                    }}
                  />
                </header>
                {entry.dialog.body}
              </div>
            </div>
          ))}
          {menu && <ContextMenu key={menu.id} menu={menu} close={closeMenu} report={report} />}
          <div className="toasts" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={'toast ' + (t.error ? 'error' : '')}>
                <Icon name={t.error ? 'close' : 'check'} size={16} />
                <span>{t.text}</span>
                {t.undo && (
                  <button
                    onClick={() => {
                      t.undo?.();
                      setToasts((old) => old.filter((x) => x.id !== t.id));
                    }}
                  >
                    undo <kbd>ctrl z</kbd>
                  </button>
                )}
              </div>
            ))}
          </div>
        </>,
        document.body,
      )}
    </Context.Provider>
  );
}
export function useUI() {
  const value = useContext(Context);
  if (!value) throw new Error('UI missing');
  return value;
}
