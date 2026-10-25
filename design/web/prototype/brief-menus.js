import { state, kinds, icon, html, update, boundary, toast, fullMotion } from './brief-state.js';
export function initBriefMenus(actions) {
  const pop = document.querySelector('#brief-popover');
  let trigger,
    type,
    agent = 'claude';
  const item = (value, image, group, selected) =>
    `<button role="menuitemradio" aria-checked="${selected === value}" data-group="${group}" data-value="${value}">${image ? icon(image, 15) : ''}${html(value)}</button>`;
  function close() {
    pop.hidden = true;
    trigger?.setAttribute('aria-expanded', 'false');
    if (trigger?.isConnected) trigger.focus();
  }
  function properties() {
    return `<div role="group" aria-label="State"><div class="pop-label">state <span><kbd>o</kbd><kbd>d</kbd><kbd>p</kbd></span></div><div class="pop-chips">${['up next', 'on it · you', 'done', 'parked'].map((value, i) => item(value, ['circle', 'arcs', 'check', 'pause'][i], 'status', state.status)).join('')}</div><p class="pop-note">${icon('fail', 12)}needs you and back follow the agent; they can't be picked</p></div>
    <div role="group" aria-label="Kind"><div class="pop-label">kind <span><kbd>tab</kbd></span></div><div class="pop-chips">${kinds.map((kind) => item(kind, 'k-' + kind, 'kind', state.kind)).join('')}</div></div>
    <div role="group" aria-label="Importance"><div class="pop-label">importance · a mark, never a sort <span><kbd>tab</kbd></span></div><div class="pop-chips">${['low', 'normal', 'high'].map((value) => item(value, value === 'high' ? 'imp-hi' : value === 'low' ? 'imp-lo' : null, 'importance', state.importance)).join('')}</div></div><p class="pop-note">← → move · enter sets it · esc closes</p>`;
  }
  function show(next, anchor) {
    if (!pop.hidden) close();
    type = next;
    trigger = anchor;
    pop.className = next === 'more' ? 'brief-popover more-popover' : 'brief-popover';
    pop.setAttribute(
      'aria-label',
      next === 'properties'
        ? 'Brief properties'
        : next === 'send'
          ? 'Send to agent'
          : 'More brief actions',
    );
    pop.innerHTML =
      next === 'properties'
        ? properties()
        : next === 'send'
          ? `<div class="pop-label">send to <b>michu-pc</b><span>2 running</span></div><div class="pop-chips">${['claude', 'codex', 'antigravity'].map((value) => item(value, null, 'agent', agent)).join('')}</div><p class="pop-note">${icon('v-board', 12)}its chat opens beside, this brief attached; enter there starts the run</p><button role="menuitem" class="send-go" data-send-go>${icon('desk', 16)}send to ${agent}<kbd>enter</kbd></button>`
          : [
              ['move to a project', 'move', 'm'],
              ['edit the wording', 'edit', 'e'],
              ['copy a prompt', 'copy', 'c'],
              ['copy the link', 'link', ''],
              ['archive', 'archive', ''],
              ['drop brief', 'drop', 'del'],
            ]
              .map(
                ([label, action, key]) =>
                  `<button role="menuitem" data-action="${action}" class="${action === 'drop' ? 'danger' : ''}">${icon({ move: 'move', edit: 'pencil', copy: 'copyi', link: 'link', archive: 'archive', drop: 'bin' }[action], 16)}<span class="menu-label">${label}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`,
              )
              .join('');
    pop.hidden = false;
    trigger?.setAttribute('aria-expanded', 'true');
    const rect = anchor.getBoundingClientRect(),
      box = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(rect.left, innerWidth - box.width - 8)) + 'px';
    pop.style.top = Math.max(8, Math.min(rect.bottom + 8, innerHeight - box.height - 8)) + 'px';
    pop.style.transformOrigin = `${Math.max(20, rect.left - parseFloat(pop.style.left))}px top`;
    if (fullMotion())
      pop.animate(
        [
          { opacity: 0, transform: 'translateY(-4px) scale(.98)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 120, easing: 'ease-out' },
      );
    pop.querySelector('[aria-checked="true"],button')?.focus();
  }
  pop.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-send-go')) {
      close();
      boundary('open chat beside', { agent, attached: true });
      return;
    }
    if (button.dataset.action) {
      const action = button.dataset.action;
      close();
      if (actions[action]) actions[action]();
      else if (action === 'archive') {
        const before = state.archived;
        update({ archived: true });
        toast('brief archived', () => update({ archived: before }));
      } else boundary('move brief to project');
      return;
    }
    const group = button.dataset.group,
      value = button.dataset.value;
    if (group === 'agent') {
      agent = value;
      pop.querySelector('[data-send-go]').innerHTML =
        `${icon('desk', 16)}send to ${agent}<kbd>enter</kbd>`;
    } else update({ [group]: value, ...(group === 'status' ? { agent: null } : {}) });
    pop
      .querySelectorAll(`[data-group="${group}"]`)
      .forEach((node) => node.setAttribute('aria-checked', node.dataset.value === value));
  };
  pop.onkeydown = (event) => {
    const button = event.target.closest('button');
    const buttons = [...pop.querySelectorAll('button')];
    const group = button?.closest('[role="group"]');
    if (type === 'send' && event.key === 'Enter') {
      event.preventDefault();
      if (button?.dataset.group === 'agent') button.click();
      pop.querySelector('[data-send-go]').click();
    } else if (type === 'more' && ['m', 'e', 'c', 'delete'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      const action = { m: 'move', e: 'edit', c: 'copy', delete: 'drop' }[event.key.toLowerCase()];
      pop.querySelector(`[data-action="${action}"]`).click();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab' && type === 'properties') {
      event.preventDefault();
      const groups = [...pop.querySelectorAll('[role="group"]')];
      groups[(groups.indexOf(group) + (event.shiftKey ? -1 : 1) + groups.length) % groups.length]
        .querySelector('button')
        .focus();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const options = group ? [...group.querySelectorAll('button')] : buttons;
      const step = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
      options[(options.indexOf(button) + step + options.length) % options.length].focus();
    } else if (type === 'properties' && ['o', 'd', 'p'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      const value = { o: 'on it · you', d: 'done', p: 'parked' }[event.key.toLowerCase()];
      pop.querySelector(`[data-value="${value}"]`).click();
    }
    event.stopPropagation();
  };
  document.addEventListener('pointerdown', (event) => {
    if (!pop.hidden && !pop.contains(event.target) && !trigger?.contains(event.target)) close();
  });
  document.querySelector('.brief-workspace').addEventListener('scroll', () => {
    if (!pop.hidden) close();
  });
  return {
    properties: (anchor) => show('properties', anchor),
    send: (anchor) => show('send', anchor),
    more: (anchor) => show('more', anchor),
    close,
  };
}
