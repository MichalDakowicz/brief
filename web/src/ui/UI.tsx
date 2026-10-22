import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { Button, IconButton } from './Button';
import type { Toast, Dialog, Menu, UIValue } from './types';
export type { MenuItem } from './types';
const Context = createContext<UIValue | null>(null);
export function UI({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]),
    [dialog, setDialog] = useState<Dialog | null>(null),
    [menu, setMenu] = useState<Menu | null>(null);
  const resolution = useRef<((answer: boolean) => void) | null>(null);
  const restore = useRef<HTMLElement | null>(null),
    root = useRef<HTMLDivElement>(null);
  const close = () => {
    resolution.current?.(false);
    resolution.current = null;
    setMenu(null);
    setDialog(null);
    restore.current?.focus();
  };
  const toast = (text: string, undo?: () => void, error = false) => {
    const id = crypto.randomUUID();
    setToasts((old) => [...old, { id, text, undo, error }].slice(-3));
    setTimeout(() => setToasts((old) => old.filter((t) => t.id !== id)), undo ? 5000 : 4500);
  };
  const report = (e: unknown) => toast(e instanceof Error ? e.message : String(e), undefined, true);
  const value: UIValue = {
    toast,
    report,
    dialog: (d) => {
      restore.current = document.activeElement as HTMLElement;
      setMenu(null);
      setDialog(d);
    },
    menu: (title, items, point) => {
      restore.current = document.activeElement as HTMLElement;
      setMenu({
        title,
        items,
        x: Math.min(point?.x ?? innerWidth / 2, innerWidth - 292),
        y: Math.min(point?.y ?? innerHeight / 3, innerHeight - 80),
      });
    },
    close,
    confirm: (title, body, action = 'drop') =>
      new Promise((resolve) => {
        resolution.current = resolve;
        restore.current = document.activeElement as HTMLElement;
        setMenu(null);
        setDialog({
          title,
          body: (
            <>
              <p className="secondary">{body}</p>
              <div className="dialog-actions">
                <Button
                  onClick={() => {
                    close();
                    resolve(false);
                  }}
                >
                  keep it <kbd>esc</kbd>
                </Button>
                <Button
                  tone="danger"
                  onClick={() => {
                    resolution.current = null;
                    resolve(true);
                    close();
                  }}
                >
                  {action} <kbd>enter</kbd>
                </Button>
              </div>
            </>
          ),
        });
      }),
  };
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('[data-nested-dialog]')) return;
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
      if (!dialog && !menu) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (menu) setMenu(null);
        else if (!dialog?.dirty) {
          const keep = resolution.current
            ? root.current?.querySelector<HTMLButtonElement>('.dialog-actions button')
            : null;
          if (keep) keep.click();
          else close();
        }
      }
      if (e.key === 'Enter' && resolution.current) {
        e.preventDefault();
        e.stopImmediatePropagation();
        root.current?.querySelector<HTMLButtonElement>('.dialog-actions button:last-child')?.click();
      }
      if (e.key === 'Tab' && dialog) {
        const controls = [
          ...(root.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]),input,textarea,select,a[href],[tabindex="0"]',
          ) ?? []),
        ];
        const first = controls[0],
          last = controls.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', handler, true);
    return () => document.removeEventListener('keydown', handler, true);
  }, [dialog, menu, toasts]);
  useEffect(() => {
    if (dialog || menu)
      requestAnimationFrame(() =>
        (
          root.current?.querySelector<HTMLElement>('[autofocus],[contenteditable="true"],input,textarea') ??
          root.current?.querySelector<HTMLElement>('button,[role="menuitem"]')
        )?.focus(),
      );
  }, [dialog, menu]);
  return (
    <Context.Provider value={value}>
      {children}
      {createPortal(
        <>
          {dialog && (
            <div className="backdrop">
              <div
                className={'dialog ' + (dialog.wide ? 'wide' : '')}
                role="dialog"
                aria-modal="true"
                aria-labelledby="dialog-title"
                ref={root}
              >
                <header>
                  <h2 id="dialog-title">{dialog.title}</h2>
                  <IconButton name="close" label="close dialog" onClick={close} />
                </header>
                {dialog.body}
              </div>
            </div>
          )}
          {menu && (
            <div
              className="menu-shield"
              onPointerDown={() => {
                setMenu(null);
                restore.current?.focus();
              }}
            >
              <div
                className="context-menu"
                role="menu"
                aria-label={menu.title}
                style={{
                  left: Math.max(8, menu.x),
                  top: Math.max(8, menu.y),
                  maxHeight: innerHeight - Math.max(8, menu.y) - 12,
                }}
                ref={root}
                onPointerDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)')],
                    at = rows.indexOf(document.activeElement as HTMLElement);
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    rows[(at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]?.focus();
                  } else if (e.key.length === 1) {
                    rows.find((r) => r.textContent?.trim().toLowerCase().startsWith(e.key.toLowerCase()))?.focus();
                  }
                }}
              >
                <div className="menu-head">{menu.title}</div>
                {menu.items.map((item, i) => (
                  <button
                    key={i}
                    role="menuitem"
                    className={item.danger ? 'danger' : ''}
                    disabled={item.disabled}
                    onClick={() => {
                      if (item.items) {
                        setMenu({
                          ...menu,
                          title: item.label,
                          items: [{ label: '‹ back', action: () => setMenu(menu) }, ...item.items],
                        });
                        return;
                      }
                      setMenu(null);
                      Promise.resolve(item.action?.()).catch(report);
                      restore.current?.focus();
                    }}
                  >
                    {item.icon && <Icon name={item.icon} size={16} />}
                    <span>{item.label}</span>
                    {item.detail && <small>{item.detail}</small>}
                    {item.items && <Icon name="next" size={14} />}
                  </button>
                ))}
              </div>
            </div>
          )}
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
