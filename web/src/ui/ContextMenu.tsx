import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from './Icon';
import type { Menu, MenuItem } from './types';
const rows = (node: HTMLElement | null) => [
  ...(node?.querySelectorAll<HTMLButtonElement>(':scope > button[role^="menuitem"]:not(:disabled)') ?? []),
];
const initial = (node: HTMLElement) =>
  node.querySelector<HTMLButtonElement>(':scope > button[aria-checked="true"]:not(:disabled)') ?? rows(node)[0];

export function ContextMenu({
  menu,
  close,
  report,
}: {
  menu: Menu;
  close: () => void;
  report: (error: unknown) => void;
}) {
  const [side, setSide] = useState<{ item: MenuItem; index: number; focus: boolean } | null>(null),
    root = useRef<HTMLDivElement>(null),
    submenu = useRef<HTMLDivElement>(null),
    hover = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusParent = () => {
    const button = root.current?.querySelector<HTMLButtonElement>('[data-row="' + side?.index + '"]');
    setSide(null);
    button?.focus();
  };
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const place = () => {
      node.style.maxHeight = Math.max(40, innerHeight - 16) + 'px';
      const box = node.getBoundingClientRect();
      node.style.left = Math.max(8, Math.min(menu.x, innerWidth - box.width - 8)) + 'px';
      node.style.top = Math.max(8, Math.min(menu.y, innerHeight - box.height - 8)) + 'px';
      node.style.visibility = 'visible';
    };
    place();
    initial(node)?.focus();
    const focusTimer = setTimeout(() => {
      if (!node.contains(document.activeElement) && !submenu.current?.contains(document.activeElement))
        initial(node)?.focus();
    }, 100);
    addEventListener('resize', place);
    return () => {
      clearTimeout(focusTimer);
      if (hover.current) clearTimeout(hover.current);
      removeEventListener('resize', place);
    };
  }, [menu]);
  useLayoutEffect(() => {
    const node = submenu.current,
      parent = root.current;
    if (!side || !node || !parent) return;
    const place = () => {
      node.style.maxHeight = Math.max(40, innerHeight - 16) + 'px';
      const box = parent.getBoundingClientRect(),
        size = node.getBoundingClientRect(),
        target = parent.querySelector<HTMLElement>('[data-row="' + side.index + '"]')?.getBoundingClientRect();
      const x = box.right - 6 + size.width <= innerWidth - 8 ? box.right - 6 : box.left - size.width + 6;
      node.style.left = Math.max(8, Math.min(x, innerWidth - size.width - 8)) + 'px';
      node.style.top = Math.max(8, Math.min(target?.top ?? box.top, innerHeight - size.height - 8)) + 'px';
      node.style.visibility = 'visible';
    };
    place();
    const focusFrame = requestAnimationFrame(() => {
      if (side.focus) rows(node)[0]?.focus();
    });
    const focusTimer = setTimeout(() => {
      if (side.focus && !node.contains(document.activeElement)) rows(node)[0]?.focus();
    }, 100);
    addEventListener('resize', place);
    return () => {
      cancelAnimationFrame(focusFrame);
      clearTimeout(focusTimer);
      removeEventListener('resize', place);
    };
  }, [side]);
  const keyboard = (event: KeyboardEvent<HTMLDivElement>, child = false) => {
    if (hover.current) clearTimeout(hover.current);
    const choices = rows(event.currentTarget),
      at = choices.indexOf(document.activeElement as HTMLButtonElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? choices.length - 1
            : (at + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length;
      choices[next]?.focus();
    } else if (event.key === 'Escape' || (event.key === 'ArrowLeft' && child)) {
      event.preventDefault();
      event.stopPropagation();
      if (child) focusParent();
      else close();
    } else if (event.key === 'ArrowRight' && !child) {
      const index = Number(choices[at]?.dataset.row),
        item = menu.items[index];
      if (item?.items) {
        event.preventDefault();
        setSide({ item, index, focus: true });
      }
    } else if (event.key === 'Tab') {
      event.preventDefault();
      close();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      [...choices.slice(at + 1), ...choices.slice(0, at + 1)]
        .find((row) => row.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()))
        ?.focus();
    }
  };
  const run = (item: MenuItem) => {
    close();
    try {
      Promise.resolve(item.action?.()).catch(report);
    } catch (error) {
      report(error);
    }
  };
  const renderItem = (item: MenuItem, index: number, child = false) => (
    <Fragment key={index}>
      {item.separatorBefore && <div className="menu-separator" role="separator" />}
      <button
        role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
        aria-checked={item.checked}
        data-row={index}
        className={(item.danger ? 'danger ' : '') + (!child && side?.index === index ? 'submenu-active' : '')}
        disabled={item.disabled || (child && !!item.items)}
        aria-haspopup={item.items ? 'menu' : undefined}
        aria-expanded={item.items ? !child && side?.index === index : undefined}
        onMouseEnter={() => {
          if (child) return;
          if (hover.current) clearTimeout(hover.current);
          hover.current = setTimeout(
            () => setSide((old) => (item.items ? (old?.index === index ? old : { item, index, focus: false }) : null)),
            120,
          );
        }}
        onClick={() => {
          if (item.items && !child) {
            if (hover.current) clearTimeout(hover.current);
            setSide({ item, index, focus: true });
          } else run(item);
        }}
      >
        {item.icon && <Icon name={item.icon} size={16} />}
        <span>{item.label}</span>
        {item.detail && <small>{item.detail}</small>}
        {item.items && <Icon name="next" size={14} />}
      </button>
    </Fragment>
  );
  return (
    <div className="menu-shield" onPointerDown={close}>
      <div
        ref={root}
        className={'context-menu' + (menu.variant === 'shelf' ? ' shelf-menu' : '')}
        role="menu"
        aria-label={menu.title}
        style={{ visibility: 'hidden' }}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => keyboard(e)}
        onAnimationEnd={(e) => {
          if (
            e.target === e.currentTarget &&
            !e.currentTarget.contains(document.activeElement) &&
            !submenu.current?.contains(document.activeElement)
          )
            initial(e.currentTarget)?.focus();
        }}
      >
        <div className="menu-head">
          {menu.detail ? (
            <>
              <b>{menu.title}</b>
              <span>{menu.detail}</span>
            </>
          ) : (
            menu.title
          )}
        </div>
        {menu.items.map((item, index) => renderItem(item, index))}
      </div>
      {side && (
        <div
          ref={submenu}
          className="context-menu context-submenu"
          role="menu"
          aria-label={side.item.label}
          style={{ visibility: 'hidden' }}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => keyboard(e, true)}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && side.focus) rows(e.currentTarget)[0]?.focus();
          }}
          onMouseEnter={() => {
            if (hover.current) clearTimeout(hover.current);
          }}
        >
          <div className="menu-head">{side.item.label}</div>
          {side.item.items?.map((item, index) => renderItem(item, index, true))}
        </div>
      )}
    </div>
  );
}
