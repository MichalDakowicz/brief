import { paintFolderOutline } from './shelf-folder-outline.js';
import {
  state,
  find,
  children,
  icon,
  escapeHtml,
  visibleItems,
  update,
  subscribe,
  band,
  mutate,
  routeFolder,
  openProject,
  stepShelf,
  confirmDrop,
} from './shelf-state.js';
export function projectArt(item, size = 32) {
  if (item.picture) return `<img class="project-picture" src="${item.picture}" alt="">`;
  if (item.svg) return `<span class="custom-icon" style="--custom:url('${item.svg}')"></span>`;
  return icon(item.icon, size);
}
function folderArt(item, expanded) {
  const preview = children(item.id);
  if (item.id === 'home')
    preview.sort(
      (a, b) =>
        ['server', 'notes', 'house'].indexOf(a.id) - ['server', 'notes', 'house'].indexOf(b.id),
    );
  return `<span class="fdt"></span><span class="fdb"></span>${
    expanded
      ? ''
      : preview
          .slice(0, 3)
          .map(
            (child, index) =>
              `<span class="fdp" style="left:${8 + index * 14}%;background:${child.color};transform:rotate(${[-7, 3, -2][index]}deg)">${projectArt(child, 17)}</span>`,
          )
          .join('')
  }<span class="fdf">${children(item.id).length}</span>`;
}
function tile(item) {
  const expanded = state.expanded.includes(item.id);
  return `<div class="pt ${item.folder ? 'fold' : ''} ${expanded ? 'open' : ''} ${state.fresh.includes(item.id) ? 'new' : ''}" data-id="${escapeHtml(item.id)}" role="gridcell"><button class="tile-main" data-tile="${escapeHtml(item.id)}" tabindex="-1" draggable="true" aria-label="${escapeHtml(item.name)}, ${item.folder ? 'folder, ' + children(item.id).length + ' projects' : item.briefs + ' briefs'}"${item.folder ? ` aria-expanded="${expanded}"` : ''}><span class="art" style="background:${item.color || 'transparent'}">${item.folder ? folderArt(item, expanded) : `${projectArt(item)}${item.pinned ? `<span class="pn">${icon('pin', 12)}</span>` : ''}${item.glitches ? `<span class="gb">${icon('k-glitch', 13)}${item.glitches}</span>` : ''}`}</span><span class="nm">${item.folder ? icon('proj', 13) : ''}${escapeHtml(item.name)}</span><span class="mt">${item.folder ? 'folder · ' + children(item.id).length : item.name.endsWith(' general') ? '' : item.briefs + ' briefs'}</span></button><button class="tile-more" data-more="${escapeHtml(item.id)}" aria-label="More: ${escapeHtml(item.name)}" tabindex="-1">${icon('more', 15)}</button>${expanded ? `<button class="close-folder" data-close="${escapeHtml(item.id)}" aria-label="Close ${escapeHtml(item.name)}">${icon('x', 13)}</button>` : ''}</div>`;
}
export function initGrid(edit, menu) {
  const grid = document.querySelector('#shelf-grid');
  let focusId;
  function render() {
    const previous = new Map(
      [...grid.querySelectorAll('[data-id]')].map((node) => [
        node.dataset.id,
        node.getBoundingClientRect(),
      ]),
    );
    const focused = document.activeElement.closest('[data-id]')?.dataset.id;
    document.querySelector('#shelf-heading').textContent = state.shelf;
    const folder = find(state.folder);
    document.querySelector('#folder-heading').textContent = folder?.name || '';
    document.querySelector('#folder-heading').hidden = !folder;
    document.querySelector('#shelf-heading').classList.toggle('crumb', !!folder);
    document.querySelector('#shelf-picker-arrow').hidden = !!folder;
    document.querySelector('#folder-options').hidden = !folder;
    document.querySelector('#shelf-count').textContent = folder
      ? children(folder.id).length
      : state.shelf === 'apps'
        ? 24 + state.items.filter((item) => !item.folder && item.shelf === 'apps').length - 14
        : state.shelf === 'every shelf'
          ? 44 + state.items.filter((item) => !item.folder).length - 14
          : visibleItems().length;
    document.querySelector('#pane-name').textContent = folder?.name || 'projects · ' + state.shelf;
    const rows = visibleItems();
    grid.innerHTML =
      rows
        .map((item) => {
          if (!item.folder || !state.expanded.includes(item.id)) return tile(item);
          return `<div class="folder-loop" role="row" aria-label="${escapeHtml(item.name)} folder">${tile(item)}${children(item.id).map(tile).join('')}</div>`;
        })
        .join('') +
      (folder
        ? `<div class="pt"><button class="new-project-tile" id="new-here">${icon('plus', 28)}<span>new project here</span></button></div>`
        : '');
    paintFolderOutline(grid);
    const motion = document.body.dataset.motion;
    if (
      motion === 'full' ||
      (motion !== 'reduced' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    ) {
      grid.querySelectorAll('[data-id]').forEach((node) => {
        const before = previous.get(node.dataset.id),
          after = node.getBoundingClientRect();
        if (before && (before.left !== after.left || before.top !== after.top))
          node.animate(
            [
              {
                transform:
                  'translate(' +
                  (before.left - after.left) +
                  'px,' +
                  (before.top - after.top) +
                  'px)',
              },
              { transform: 'none' },
            ],
            { duration: 200, easing: 'ease-out' },
          );
      });
    }
    document.querySelector('#shelf-empty').hidden = rows.length > 0 || !!folder;
    document.querySelector('#empty-name').textContent = 'nothing on ' + state.shelf + ' yet';
    const buttons = [...grid.querySelectorAll('[data-tile]')];
    if (!buttons.some((button) => button.dataset.tile === focusId))
      focusId = buttons[0]?.dataset.tile;
    buttons.forEach((button) => (button.tabIndex = button.dataset.tile === focusId ? 0 : -1));
    if (focused)
      grid.querySelector(`[data-tile="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
  }
  function toggle(id) {
    update({
      expanded: state.expanded.includes(id)
        ? state.expanded.filter((key) => key !== id)
        : [...state.expanded, id],
      fresh: [],
    });
  }
  grid.addEventListener('focusin', (event) => {
    if (!event.target.dataset.tile) return;
    focusId = event.target.dataset.tile;
    grid
      .querySelectorAll('[data-tile]')
      .forEach((button) => (button.tabIndex = button === event.target ? 0 : -1));
  });
  grid.addEventListener('click', (event) => {
    const more = event.target.closest('[data-more]');
    if (more) return menu(more.dataset.more, more);
    const close = event.target.closest('[data-close]');
    if (close) return toggle(close.dataset.close);
    if (event.target.closest('#new-here')) return edit(null);
    const button = event.target.closest('[data-tile]');
    if (!button) return;
    const item = find(button.dataset.tile);
    if (event.ctrlKey || event.metaKey) {
      openProject(item.id, 'tab');
    } else if (item.folder) toggle(item.id);
    else openProject(item.id);
  });
  grid.addEventListener('auxclick', (event) => {
    const button = event.target.closest('[data-tile]');
    if (event.button === 1 && button) {
      event.preventDefault();
      const item = find(button.dataset.tile);
      openProject(item.id, 'tab');
    }
  });
  grid.addEventListener('contextmenu', (event) => {
    const tile = event.target.closest('[data-id]');
    if (tile) {
      event.preventDefault();
      menu(tile.dataset.id, event.target, event);
    }
  });
  grid.addEventListener('keydown', (event) => {
    const button = event.target.closest('[data-tile]');
    if (!button) return;
    const id = button.dataset.tile,
      item = find(id),
      buttons = [...grid.querySelectorAll('[data-tile]')],
      index = buttons.indexOf(button);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      if (event.altKey && ['ArrowLeft', 'ArrowRight'].includes(event.key))
        return reorder(id, event.key === 'ArrowRight' ? 1 : -1);
      let next = index;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
        next = (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
      else {
        const rect = button.getBoundingClientRect();
        const candidates = buttons
          .map((b, i) => ({ rect: b.getBoundingClientRect(), i }))
          .filter((v) =>
            event.key === 'ArrowDown' ? v.rect.top > rect.top + 2 : v.rect.top < rect.top - 2,
          );
        candidates.sort(
          (a, b) =>
            Math.abs(a.rect.top - rect.top) - Math.abs(b.rect.top - rect.top) ||
            Math.abs(a.rect.left - rect.left) - Math.abs(b.rect.left - rect.left),
        );
        next = candidates[0]?.i ?? index;
      }
      buttons[next].focus();
    }
    if (event.key === ' ' && item.folder) {
      event.preventDefault();
      toggle(id);
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      item.folder
        ? routeFolder(id)
        : openProject(id, event.ctrlKey || event.metaKey ? 'beside' : 'here');
    }
    if (event.key.toLowerCase() === 'e') {
      event.preventDefault();
      edit(id);
    }
    if (event.key === 'Delete') {
      event.preventDefault();
      confirmDrop(id, button);
    }
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      menu(id, button);
    }
    if (['[', ']'].includes(event.key)) {
      event.preventDefault();
      stepShelf(event.key === ']' ? 1 : -1);
    }
  });
  function reorder(id, direction) {
    const item = find(id),
      peers = state.items.filter(
        (row) => row.shelf === item.shelf && row.parent === item.parent && band(row) === band(item),
      ),
      index = peers.indexOf(item),
      other = peers[index + direction];
    if (!other) return;
    mutate(
      'moved ' + item.name,
      () => {
        const a = state.items.indexOf(item),
          b = state.items.indexOf(other);
        [state.items[a], state.items[b]] = [state.items[b], state.items[a]];
      },
      [id],
    );
    announcePlace(id, index + direction + 1, peers.length);
  }
  function announcePlace(id, index, count) {
    document.querySelector('#status').textContent =
      find(id).name + ', place ' + index + ' of ' + count;
  }
  new ResizeObserver(() => paintFolderOutline(grid)).observe(grid);
  subscribe(render);
  render();
  return { render, toggle };
}
